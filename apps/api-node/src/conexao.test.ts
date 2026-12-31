import { createServer } from "node:net";
import { openMigratedDatabase } from "@projeto/core";
import { describe, expect, test } from "vitest";
import { conferirConexao, explicarFalha } from "./conexao.ts";

describe("a conexão do banco que está no ar", () => {
  test("a certa passa como veio", () => {
    for (const certa of ["postgresql://dono:x@banco/projeto", "postgres://dono:x@ep-1.sa-east-1.aws.neon.tech/neondb?sslmode=require"]) {
      expect(conferirConexao(certa)).toBe(certa);
    }
  });

  test("a que não é do PostgreSQL, ou veio com o comando psql junto, diz o que copiar, sem mostrar a senha", () => {
    for (const errada of ["base", "psql 'postgresql://dono:segredo@banco/projeto'", '"postgresql://dono:segredo@banco/projeto"', "https://console.neon.tech/segredo"]) {
      expect(() => conferirConexao(errada), errada).toThrow(/DATABASE_URL.*postgresql:\/\//s);
      expect(() => conferirConexao(errada), errada).not.toThrow(/segredo/);
    }
  });

  test("a que não se lê como endereço diz como escrever a senha com sinais, sem mostrá-la", () => {
    for (const errada of ["postgresql://dono:se#gredo@banco/projeto", "postgresql://dono:se/gredo@banco/projeto", "postgresql://dono:gredo@banco:porta/projeto"]) {
      expect(() => conferirConexao(errada), errada).toThrow(/DATABASE_URL.*%23/s);
      expect(() => conferirConexao(errada), errada).not.toThrow(/gredo/);
    }
    expect(conferirConexao("postgresql://dono:se%23gredo@banco/projeto")).toContain("%23");
  });

  test("a agrupada do Neon é recusada antes de falhar nas migrations, com o nome da opção a desligar", () => {
    expect(() => conferirConexao("postgresql://dono:segredo@ep-1-pooler.sa-east-1.aws.neon.tech/neondb")).toThrow(/-pooler.*Connection pooling/s);
    // Só o endereço conta: um banco pode ter esse nome.
    expect(conferirConexao("postgresql://dono:x@banco/meu-pooler")).toContain("meu-pooler");
  });

  test("o servidor que não responde, a senha errada e o banco que não existe falam da variável", async () => {
    const porta = await new Promise<number>((pronta) => {
      const servidor = createServer().listen(0, "127.0.0.1", () => {
        const { port } = servidor.address() as { port: number };
        servidor.close(() => pronta(port));
      });
    });
    const erro = await openMigratedDatabase({ databaseUrl: `postgresql://a:x@127.0.0.1:${porta}/b`, migrationsDir: "." }).catch((e: unknown) => e);
    expect(explicarFalha(erro)).toMatch(/não respondeu.*DATABASE_URL/s);
    expect(explicarFalha(Object.assign(new Error("password authentication failed"), { code: "28P01" }))).toMatch(/senha.*DATABASE_URL/s);
    expect(explicarFalha(Object.assign(new Error("no pg_hba.conf entry for host, no encryption"), { code: "28000" }))).toMatch(/DATABASE_URL.*sslmode=require/s);
    expect(explicarFalha(Object.assign(new AggregateError([new Error("connect ENETUNREACH")]), { code: "ENETUNREACH" }))).toMatch(/não respondeu.*DATABASE_URL/s);
    expect(explicarFalha(Object.assign(new Error('database "x" does not exist'), { code: "3D000" }))).toMatch(/Não existe.*DATABASE_URL/s);
  });

  test("o que não é da conexão continua com a mensagem que tinha", () => {
    expect(explicarFalha(new Error("a migration 0004 falhou"))).toBe("a migration 0004 falhou");
  });
});
