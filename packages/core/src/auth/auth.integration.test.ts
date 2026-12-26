import { resolve } from "node:path";
import { PAPEIS } from "@projeto/contract";
import { sql } from "kysely";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import type { ManagedDatabase } from "../db/database.ts";
import { openMigratedDatabase } from "../db/migrator/migrator.ts";
import { runInUnitOfWork } from "../db/unit-of-work.ts";
import { AUTH_SCOPE, criarConta, type NovaConta, removerConta } from "./accounts.ts";
import { DatabaseAuthenticator } from "./authenticator.ts";
import { hashPassword, verifyPassword } from "./password.ts";

const PAPEL = PAPEIS[0];
const ANA: NovaConta = { email: "Ana@Exemplo.br ", displayName: " Ana ", role: PAPEL, password: "segredo-da-ana" };

describe("contas, login e sessão", () => {
  let managed: ManagedDatabase;
  let auth: DatabaseAuthenticator;
  let anaId: string;

  beforeAll(async () => {
    const migrationsDir = resolve(import.meta.dirname, "../../../../contracts/db/migrations");
    managed = await openMigratedDatabase({ databaseUrl: "pglite://memory", migrationsDir });
    auth = new DatabaseAuthenticator(managed.db);
    anaId = (await criarConta(managed.db, ANA)).userId;
  });
  afterAll(() => managed?.close());

  const comoAuth = <T>(consulta: ReturnType<typeof sql<T>>) =>
    runInUnitOfWork(managed.db, AUTH_SCOPE, async (trx) => (await consulta.execute(trx)).rows);

  test("a senha não aparece no banco, e a mesma senha gera resumos diferentes", async () => {
    const [linha] = await comoAuth(sql<{ email: string; password_hash: string }>`SELECT email, password_hash FROM accounts`);
    expect(linha!.email).toBe("ana@exemplo.br");
    expect(linha!.password_hash).toMatch(/^scrypt\$32768\$8\$3\$/);
    expect(linha!.password_hash).not.toContain(ANA.password);
    const outro = await hashPassword(ANA.password);
    expect(outro).not.toBe(linha!.password_hash);
    expect(await verifyPassword(ANA.password, outro)).toBe(true);
    expect(await verifyPassword("segredo-da-anA", outro)).toBe(false);
    expect(await verifyPassword(ANA.password, "texto-solto")).toBe(false);
  });

  test("entra com o e-mail em outra caixa, a sessão resolve e o logout a encerra", async () => {
    const sessao = await auth.login(" ANA@exemplo.br", ANA.password, "r-1");
    expect(sessao.principal).toEqual({ userId: anaId, role: PAPEL, displayName: "Ana", email: "ana@exemplo.br" });
    expect(await auth.resolveSession(sessao.sessionId)).toEqual({ principal: sessao.principal, csrfToken: sessao.csrfToken });
    await auth.logout(sessao.sessionId, sessao.principal);
    expect(await auth.resolveSession(sessao.sessionId)).toBeNull();
    expect(await auth.resolveSession("")).toBeNull();
  });

  test("senha errada, conta que não existe e conta inativa devolvem a mesma resposta 401", async () => {
    const { userId } = await criarConta(managed.db, { ...ANA, email: "inativa@exemplo.br" });
    await comoAuth(sql`UPDATE accounts SET active = false WHERE id = ${userId}::uuid`);
    const recusa = { code: "unauthenticated", detail: "E-mail ou senha incorretos." };
    await expect(auth.login("ana@exemplo.br", "errada")).rejects.toMatchObject(recusa);
    await expect(auth.login("ninguem@exemplo.br", ANA.password)).rejects.toMatchObject(recusa);
    await expect(auth.login("inativa@exemplo.br", ANA.password)).rejects.toMatchObject(recusa);
  });

  test("a recusa fica na auditoria, com o motivo e sem a senha", async () => {
    await managed.rawExec("RESET ROLE");
    const { rows } = await sql<{ motivo: string; tudo: string }>`
      SELECT motivo, row_to_json(e)::text AS tudo FROM auditoria.eventos e WHERE acao = 'auth.login' AND resultado = 'negado' ORDER BY id
    `.execute(managed.db);
    await managed.rawExec("SET ROLE app");
    expect(rows.map((r) => r.motivo)).toEqual(["senha-incorreta", "conta-inexistente", "conta-inativa"]);
    expect(rows.map((r) => r.tudo).join()).not.toMatch(/errada|segredo/);
  });

  test("sessão vencida e conta desativada depois do login deixam de valer", async () => {
    const vencida = await auth.login("ana@exemplo.br", ANA.password);
    await comoAuth(sql`UPDATE sessions SET expires_at = now() - interval '1 second' WHERE id = ${vencida.sessionId}`);
    expect(await auth.resolveSession(vencida.sessionId)).toBeNull();
    const ativa = await auth.login("ana@exemplo.br", ANA.password);
    await comoAuth(sql`UPDATE accounts SET active = false WHERE id = ${anaId}::uuid`);
    expect(await auth.resolveSession(ativa.sessionId)).toBeNull();
    await comoAuth(sql`UPDATE accounts SET active = true WHERE id = ${anaId}::uuid`);
  });

  test("e-mail repetido, com outra caixa, é 409; dado inválido é 400 e diz o campo", async () => {
    await expect(criarConta(managed.db, { ...ANA, email: "ANA@EXEMPLO.BR" })).rejects.toMatchObject({ code: "email-ja-cadastrado", status: 409 });
    await expect(criarConta(managed.db, { ...ANA, email: "bia@exemplo.br", password: "curta" })).rejects.toMatchObject({
      errors: [{ field: "password", message: "senha tem no mínimo 8 caracteres" }],
    });
    await expect(criarConta(managed.db, { ...ANA, email: "bia@exemplo.br", role: "papel-que-nao-existe" as never })).rejects.toMatchObject({
      code: "validation-error",
      errors: [expect.objectContaining({ field: "role" })],
    });
  });

  test("removerConta desfaz a conta e as sessões dela", async () => {
    const { userId } = await criarConta(managed.db, { ...ANA, email: "breve@exemplo.br" });
    const sessao = await auth.login("breve@exemplo.br", ANA.password);
    await removerConta(managed.db, userId);
    expect(await auth.resolveSession(sessao.sessionId)).toBeNull();
    await expect(criarConta(managed.db, { ...ANA, email: "breve@exemplo.br" })).resolves.toBeDefined();
  });
});
