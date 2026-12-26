// O que só o banco responde: a restrição de unicidade, o que a role pode e o caminho de ida e volta dos dados.
import { resolve } from "node:path";
import { type ManagedDatabase, openMigratedDatabase, runInUnitOfWork } from "@projeto/core";
import { sql } from "kysely";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { Obra } from "../dominio/obra.ts";
import { ACERVO_SCOPE } from "../fatias/compartilhado.ts";
import { criarAcervoFacadeEmProcesso } from "../publico/index.ts";
import { KyselyObraRepository } from "./kysely-obra-repository.ts";

const nova = (titulo: string, isbn: string | null) =>
  Obra.catalogar({ titulo, autores: ["Eric Evans", "Vaughn Vernon"], assunto: "Arquitetura", isbn }).props;

describe("spec 001 · acervo no PostgreSQL", () => {
  let managed: ManagedDatabase;

  beforeAll(async () => {
    const migrationsDir = resolve(import.meta.dirname, "../../../../contracts/db/migrations");
    managed = await openMigratedDatabase({ databaseUrl: "pglite://memory", migrationsDir });
  });
  afterAll(() => managed?.close());

  const inserir = (obra: ReturnType<typeof nova>) =>
    runInUnitOfWork(managed.db, ACERVO_SCOPE, (trx) => new KyselyObraRepository(trx).inserir(obra));

  test("[1.1] [2.1] a obra volta do banco igual à que foi gravada", async () => {
    const obra = nova("Domain-Driven Design", "978-0-321-12521-7");
    await inserir(obra);
    const lida = await runInUnitOfWork(managed.db, ACERVO_SCOPE, (trx) => new KyselyObraRepository(trx).buscarPorId(obra.id));
    expect(lida).toEqual(obra);
  });

  test("[1.3] dois cadastros simultâneos do mesmo ISBN: um entra, o outro é 409", async () => {
    const isbn = "978-0-13-449416-6";
    const resultados = await Promise.allSettled([inserir(nova("Primeira", isbn)), inserir(nova("Segunda", isbn))]);
    expect(resultados.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
    const recusada = resultados.find((r) => r.status === "rejected") as PromiseRejectedResult;
    expect(recusada.reason).toMatchObject({ code: "isbn-ja-cadastrado" });
  });

  test("a role do Acervo não lê as contas do login nem apaga obra", async () => {
    const comoAcervo = (consulta: ReturnType<typeof sql>) =>
      runInUnitOfWork(managed.db, ACERVO_SCOPE, (trx) => consulta.execute(trx));
    await expect(comoAcervo(sql`SELECT * FROM auth.accounts`)).rejects.toThrow(/permission denied/);
    await expect(comoAcervo(sql`DELETE FROM acervo.obras`)).rejects.toThrow(/permission denied/);
  });

  test("a fachada devolve só o resumo que outro módulo pode ver, e null quando a obra não existe", async () => {
    const obra = nova("Implementing Domain-Driven Design", "9780321834577");
    await inserir(obra);
    const acervo = criarAcervoFacadeEmProcesso(managed.db);
    expect(await acervo.buscarObra(obra.id)).toEqual({ id: obra.id, titulo: "Implementing Domain-Driven Design" });
    expect(await acervo.buscarObra("0193b2c0-0000-7000-8000-000000000099")).toBeNull();
  });
});
