// "fabio" acha "Fábio"? No PostgreSQL de verdade, porque quem compara é ele.
import { type Kysely, sql } from "kysely";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { containsText, forSearch } from "./search.ts";
import { createManagedDatabase, type ManagedDatabase } from "./db/database.ts";

type Banco = { pessoas: { nome: string | null } };

describe("a busca por texto", () => {
  let managed: ManagedDatabase;
  beforeAll(async () => {
    managed = await createManagedDatabase({ databaseUrl: "pglite://memory", identity: "owner" });
    await sql`create temporary table pessoas (nome text)`.execute(managed.db);
    await sql`insert into pessoas values ('Fábio de Souza'), ('Conceição Lima'), ('Desconto de 10%'), ('Ana · 98765432100'), ('Rui · 123.456.789-09'), (null)`.execute(managed.db);
  });
  afterAll(() => managed.close());

  const nomesCom = async (termo: string) => {
    const linhas = await (managed.db as unknown as Kysely<Banco>).selectFrom("pessoas").select("nome").where(containsText("nome", termo)).execute();
    return linhas.map(({ nome }) => nome);
  };

  test("ignora acento e maiúscula, dos dois lados", async () => {
    expect(await nomesCom("fabio")).toEqual(["Fábio de Souza"]);
    expect(await nomesCom("CONCEIÇÃO")).toEqual(["Conceição Lima"]);
  });

  test("acha o nome estrangeiro e o que foi copiado de um PDF, com o acento separado da letra", async () => {
    const nomes = ["Antonín Dvořák", "Nikola Jokić", "Anaý", "Fábio Nunes".normalize("NFD")];
    for (const nome of nomes) await sql`insert into pessoas values (${nome})`.execute(managed.db);
    for (const [termo, nome] of [["Dvořák", nomes[0]], ["jokic", nomes[1]], ["anaý", nomes[2]], ["Fábio Nunes", nomes[3]]] as const) {
      expect(await nomesCom(termo), termo).toEqual([nome]);
    }
    for (const nome of nomes) await sql`delete from pessoas where nome = ${nome}`.execute(managed.db);
  });

  test("acha as palavras em qualquer ordem, mesmo com outra no meio, e só se todas estão lá", async () => {
    expect(await nomesCom(" souza  fabio ")).toEqual(["Fábio de Souza"]);
    expect(await nomesCom("fabio lima")).toEqual([]);
  });

  test("o CPF é achado com ou sem os pontos, esteja como estiver no banco", async () => {
    expect(await nomesCom("987.654")).toEqual(["Ana · 98765432100"]);
    expect(await nomesCom("12345678909")).toEqual(["Rui · 123.456.789-09"]);
    expect(await nomesCom("ana 987.654.321-00")).toEqual(["Ana · 98765432100"]);
  });

  test("o % e o _ são texto, e não curinga", async () => {
    expect(await nomesCom("%")).toEqual(["Desconto de 10%"]);
    expect(await nomesCom("_")).toEqual([]);
  });

  test("sem termo, devolve todos", async () => {
    expect(await nomesCom("  ")).toHaveLength(6);
    expect(await nomesCom(" - ")).toHaveLength(6);
  });

  test("forSearch serve ao repositório em memória", () => {
    expect(forSearch("Fábio")).toBe("fabio");
  });
});
