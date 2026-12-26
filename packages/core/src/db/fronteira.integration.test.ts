// As fronteiras que o banco faz cumprir, num PostgreSQL de verdade (PGlite, em memória).
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { sql } from "kysely";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { Mediator, type UseCase } from "../mediator/mediator.ts";
import { becomeApp, createManagedDatabase, type ManagedDatabase } from "./database.ts";
import { migrateDatabase } from "./migrator/migrator.ts";
import { runInUnitOfWork } from "./unit-of-work.ts";

const MIGRATIONS_DIR = resolve(import.meta.dirname, "../../../../contracts/db/migrations");
const LOJA = { role: "mod_loja", searchPath: "loja" };

/** Uma migration de módulo como a que o `npm run novo:modulo` cria. */
const MIGRATION_DE_MODULO = `
  CREATE ROLE mod_loja NOLOGIN;
  GRANT mod_loja TO app;
  GRANT mod_loja TO CURRENT_USER WITH INHERIT FALSE, SET TRUE;
  CREATE SCHEMA loja;
  GRANT USAGE ON SCHEMA loja TO mod_loja;
  GRANT USAGE ON SCHEMA auditoria TO mod_loja;
  GRANT INSERT ON auditoria.eventos TO mod_loja;
  CREATE TABLE loja.vendas (id integer PRIMARY KEY);
  GRANT SELECT, INSERT ON loja.vendas TO mod_loja;
  CREATE EXTENSION IF NOT EXISTS btree_gist;
  CREATE TABLE loja.reservas (
    sala_id uuid NOT NULL, inicio timestamptz NOT NULL, fim timestamptz NOT NULL,
    EXCLUDE USING gist (sala_id WITH =, tstzrange(inicio, fim) WITH &&)
  );
  GRANT SELECT, INSERT ON loja.reservas TO mod_loja;
`;

const quemSou = async (managed: ManagedDatabase): Promise<string> =>
  (await sql<{ u: string }>`SELECT current_user AS u`.execute(managed.db)).rows[0]!.u;

describe.each([
  { dono: "superusuário (PGlite e PostgreSQL local)", preparar: async (_m: ManagedDatabase) => undefined },
  {
    dono: "usuário comum com CREATEROLE (o caso do Neon)",
    preparar: async (m: ManagedDatabase) => {
      await m.rawExec(`
        CREATE ROLE dono LOGIN CREATEROLE;
        DO $$ BEGIN EXECUTE format('GRANT CREATE ON DATABASE %I TO dono', current_database()); END $$;
        SET SESSION AUTHORIZATION dono;
      `);
      const eu = await sql<{ s: boolean }>`SELECT rolsuper AS s FROM pg_roles WHERE rolname = session_user`.execute(m.db);
      expect(eu.rows[0]!.s).toBe(false);
    },
  },
])("fronteiras no banco · dono: $dono", ({ preparar }) => {
  let managed: ManagedDatabase;
  let pasta: string;

  beforeAll(async () => {
    pasta = mkdtempSync(join(tmpdir(), "fronteira-"));
    cpSync(MIGRATIONS_DIR, pasta, { recursive: true });
    writeFileSync(join(pasta, "9000_loja.sql"), MIGRATION_DE_MODULO);
    managed = await createManagedDatabase({ databaseUrl: "pglite://memory", identity: "owner" });
    await preparar(managed);
    await migrateDatabase(managed, pasta);
    await becomeApp(managed);
  });

  afterAll(async () => {
    await managed?.close();
    rmSync(pasta, { recursive: true, force: true });
  });

  test("a conexão trabalha como app: consulta fora do mediador é recusada", async () => {
    expect(await quemSou(managed)).toBe("app");
    await expect(sql`SELECT * FROM auth.accounts`.execute(managed.db)).rejects.toThrow(/permission denied/);
    await expect(sql`SELECT * FROM loja.vendas`.execute(managed.db)).rejects.toThrow(/permission denied/);
  });

  test("a transação veste a role do módulo, grava, e a conexão volta a ser app", async () => {
    await runInUnitOfWork(managed.db, LOJA, async (trx) => {
      const eu = await sql<{ u: string }>`SELECT current_user AS u`.execute(trx);
      expect(eu.rows[0]!.u).toBe("mod_loja");
      await sql`INSERT INTO vendas (id) VALUES (1)`.execute(trx);
    });
    expect(await quemSou(managed)).toBe("app");
  });

  test("um módulo não lê o schema do outro, nem a trilha de auditoria", async () => {
    const lerContas = runInUnitOfWork(managed.db, LOJA, (trx) => sql`SELECT * FROM auth.accounts`.execute(trx));
    await expect(lerContas).rejects.toThrow(/permission denied for schema auth/);
    const lerAuditoria = runInUnitOfWork(managed.db, LOJA, (trx) => sql`SELECT * FROM auditoria.eventos`.execute(trx));
    await expect(lerAuditoria).rejects.toThrow(/permission denied for table eventos/);
    expect(await quemSou(managed)).toBe("app");
  });

  test("uma transação dentro da outra é recusada na hora, com o que fazer, em vez de travar o banco", async () => {
    const aninhada = runInUnitOfWork(managed.db, LOJA, () => runInUnitOfWork(managed.db, LOJA, async () => "nunca"));
    await expect(aninhada).rejects.toThrow(/mod_loja está aberta.*prepare.*afterCommit/);
    const emSeguida = await runInUnitOfWork(managed.db, LOJA, async () => "livre");
    expect(emSeguida).toBe("livre");
  });

  test("o banco recusa dois registros no mesmo período, com a restrição de contracts/db/README.md", async () => {
    const reservar = (inicio: string, fim: string) =>
      runInUnitOfWork(managed.db, LOJA, (trx) =>
        sql`INSERT INTO reservas VALUES ('0193b2c0-0000-7000-8000-000000000001', ${inicio}::timestamptz, ${fim}::timestamptz)`.execute(trx),
      );
    await reservar("2027-03-01T10:00Z", "2027-03-01T12:00Z");
    await reservar("2027-03-01T12:00Z", "2027-03-01T14:00Z");
    await expect(reservar("2027-03-01T11:00Z", "2027-03-01T13:00Z")).rejects.toMatchObject({ code: "23P01" });
  });

  test("a auditoria é atômica: se o negócio falha, nem a linha nem o evento ficam", async () => {
    const mediator = new Mediator({ db: managed.db });
    const vender = (falha: boolean): UseCase<Record<string, never>, void> => ({
      name: "loja.vender",
      scope: LOJA,
      handle: async ({ trx, emit }) => {
        await sql`INSERT INTO vendas (id) VALUES (${falha ? 2 : 3})`.execute(trx);
        emit({ action: "venda.registrada", resourceType: "venda", resourceId: falha ? "2" : "3" });
        // Dois registros com a mesma chave: o PostgreSQL recusa e desfaz a transação inteira.
        if (falha) await sql`INSERT INTO vendas (id) VALUES (2)`.execute(trx);
      },
    });
    await expect(mediator.send(vender(true), {})).rejects.toThrow(/duplicate key/);
    await mediator.send(vender(false), {});

    await managed.rawExec("RESET ROLE");
    try {
      const eventos = await sql<{ recurso_id: string }>`
        SELECT recurso_id FROM auditoria.eventos WHERE acao = 'venda.registrada'
      `.execute(managed.db);
      expect(eventos.rows).toEqual([{ recurso_id: "3" }]);
      const vendas = await sql<{ id: number }>`SELECT id FROM loja.vendas WHERE id > 1`.execute(managed.db);
      expect(vendas.rows).toEqual([{ id: 3 }]);
    } finally {
      await becomeApp(managed);
    }
  });
});
