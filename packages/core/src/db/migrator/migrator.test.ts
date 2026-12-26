import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { createManagedDatabase } from "../database.ts";
import { loadMigrations, migrateDatabase, pendingMigrations } from "./migrator.ts";

let pasta: string;
const escrever = (nome: string, conteudo: string): void => writeFileSync(join(pasta, nome), conteudo);

beforeEach(() => {
  pasta = mkdtempSync(join(tmpdir(), "migrations-"));
});
afterEach(() => {
  rmSync(pasta, { recursive: true, force: true });
});

describe("migrations", () => {
  test("o mesmo arquivo com CRLF e com LF tem o mesmo checksum", () => {
    escrever("0001_a.sql", "CREATE TABLE a (id int);\nSELECT 1;\n");
    const comLf = loadMigrations(pasta)[0]!.checksum;
    escrever("0001_a.sql", "CREATE TABLE a (id int);\r\nSELECT 1;\r\n");
    expect(loadMigrations(pasta)[0]!.checksum).toBe(comLf);
    escrever("0001_a.sql", "CREATE TABLE a (id int);\nSELECT 2;\n");
    expect(loadMigrations(pasta)[0]!.checksum).not.toBe(comLf);
  });

  test("nome fora do padrão e número repetido são recusados", () => {
    escrever("1_a.sql", "SELECT 1;");
    expect(() => loadMigrations(pasta)).toThrow(/nome de migration inválido: '1_a.sql'/);
    rmSync(join(pasta, "1_a.sql"));
    escrever("0001_a.sql", "SELECT 1;");
    escrever("0001_b.sql", "SELECT 1;");
    expect(() => loadMigrations(pasta)).toThrow(/duas migrations com o número 0001/);
  });

  test("migration editada depois de aplicada, sumida ou fora de ordem para tudo", () => {
    escrever("0001_a.sql", "SELECT 1;");
    escrever("0003_c.sql", "SELECT 3;");
    const [a, c] = loadMigrations(pasta) as [never, never];
    expect(() => pendingMigrations([a], [{ version: "0001", name: "a", checksum: "outro" }])).toThrow(/mudou depois de aplicada/);
    expect(() => pendingMigrations([a], [{ version: "0002", name: "b", checksum: "x" }])).toThrow(/o arquivo sumiu/);
    expect(() => pendingMigrations([a, c], [c])).toThrow(/0001_a.sql está fora de ordem/);
    expect(pendingMigrations([a, c], [a])).toEqual([c]);
  });

  test("aplica o que falta uma vez só; a que falha é desfeita inteira e diz o nome do arquivo", async () => {
    escrever("0001_a.sql", "CREATE TABLE a (id int);\nCREATE TABLE b (id int);\n");
    const managed = await createManagedDatabase({ databaseUrl: "pglite://memory", identity: "owner" });
    try {
      expect(await migrateDatabase(managed, pasta)).toEqual(["0001"]);
      expect(await migrateDatabase(managed, pasta)).toEqual([]);

      escrever("0002_c.sql", "CREATE TABLE c (id int);\nCREATE TABLE a (id int);\n");
      await expect(migrateDatabase(managed, pasta)).rejects.toThrow(/0002_c.sql falhou e foi desfeita: .*already exists/);
      escrever("0002_c.sql", "CREATE TABLE c (id int);\n");
      expect(await migrateDatabase(managed, pasta)).toEqual(["0002"]);
    } finally {
      await managed.close();
    }
  });
});
