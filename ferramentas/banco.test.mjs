import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { openMigratedDatabase } from "@projeto/core";
import { sql } from "kysely";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { escreverBanco, lerTabelas } from "./lib/banco.mjs";

const BASE = "0001_login_e_auditoria.sql";

describe("npm run banco: o modelo do banco sai das migrations", () => {
  let banco;
  let tabelas;
  let pasta;

  beforeAll(async () => {
    // Só a migration da base: as dos módulos são do projeto e mudam a cada tabela nova
    pasta = mkdtempSync(join(tmpdir(), "banco-"));
    mkdirSync(join(pasta, "migrations"));
    copyFileSync(resolve(import.meta.dirname, "../contracts/db/migrations", BASE), join(pasta, "migrations", BASE));
    banco = await openMigratedDatabase({ databaseUrl: "pglite://memory", migrationsDir: join(pasta, "migrations") });
    // Dois módulos como os da biblioteca do curso. A identidade da API não cria tabela: quem cria é o dono do banco.
    await sql`RESET SESSION AUTHORIZATION`.execute(banco.db);
    await sql`RESET ROLE`.execute(banco.db);
    for (const comando of [
      "CREATE SCHEMA livros", "CREATE SCHEMA balcao",
      "CREATE TABLE livros.volumes (id uuid PRIMARY KEY, titulo text NOT NULL)",
      "CREATE TABLE balcao.exemplares (id uuid PRIMARY KEY, volume_id uuid NOT NULL)",
      "CREATE TABLE balcao.emprestimos (id uuid PRIMARY KEY, exemplar_id uuid NOT NULL REFERENCES balcao.exemplares(id), previsto_para timestamp)",
      "CREATE TABLE balcao.cancelamentos (emprestimo_id uuid PRIMARY KEY REFERENCES balcao.emprestimos(id), motivo varchar(200))",
      "CREATE TABLE balcao.reservas (id uuid PRIMARY KEY, volume_id uuid NOT NULL, exemplar_atribuido_id uuid REFERENCES balcao.exemplares(id), emprestimo_id uuid)",
      "CREATE SCHEMA recados", "CREATE TABLE recados.envios (id uuid PRIMARY KEY, evento_id uuid NOT NULL)",
    ]) await sql.raw(comando).execute(banco.db);
    tabelas = await lerTabelas(banco.db);
  });

  afterAll(async () => {
    await banco?.close();
    if (pasta) rmSync(pasta, { recursive: true, force: true });
  });

  test("a chave estrangeira aparece como FK e com uma linha; o id de outro schema é uma coluna comum, com a nota", () => {
    const { texto } = escreverBanco(tabelas);
    const [, balcao] = /## balcao\n\n```mermaid\nerDiagram\n([\s\S]*?)\n```/.exec(texto);
    expect(balcao.split("\n").map((linha) => linha.slice(2))).toEqual([
      "cancelamentos {", "  uuid emprestimo_id PK, FK", "  varchar motivo", "}",
      "emprestimos {", "  uuid id PK", "  uuid exemplar_id FK", "  timestamp previsto_para", "}",
      "exemplares {", "  uuid id PK", '  uuid volume_id "id de livros.volumes, sem FK"', "}",
      "reservas {", "  uuid id PK", '  uuid volume_id "id de livros.volumes, sem FK"', "  uuid exemplar_atribuido_id FK", "  uuid emprestimo_id", "}",
      "emprestimos ||--o| cancelamentos : emprestimo_id",
      "exemplares ||--o{ emprestimos : exemplar_id",
      "exemplares |o--o{ reservas : exemplar_atribuido_id",
    ]);
    expect(texto).toContain("Identificadores de outro schema, sem chave estrangeira:\n\n- `exemplares.volume_id` guarda o `id` de `livros.volumes`\n- `reservas.volume_id` guarda o `id` de `livros.volumes`\n");
  });

  test("o id de uma tabela do mesmo schema, sem chave estrangeira, vira um aviso", () => {
    expect(escreverBanco(tabelas).avisos).toEqual([
      "balcao.reservas.emprestimo_id parece guardar o id de balcao.emprestimos, do mesmo schema, e não é chave estrangeira. Falta o REFERENCES numa migration?",
    ]);
  });

  /** Aplica os comandos numa transação que se desfaz, e devolve o que o documento diria. */
  async function comTabelas(...comandos) {
    let lido;
    await sql`BEGIN`.execute(banco.db);
    try {
      for (const comando of ["CREATE SCHEMA vendas", "CREATE TABLE vendas.pedidos (id uuid PRIMARY KEY)", ...comandos]) await sql.raw(comando).execute(banco.db);
      lido = escreverBanco((await lerTabelas(banco.db)).filter(({ schema }) => ["vendas", "livros"].includes(schema)));
    } finally {
      await sql`ROLLBACK`.execute(banco.db);
    }
    return { ...lido, linhas: lido.texto.split("\n").filter((linha) => linha.includes("--")).map((linha) => linha.trim()).slice(2) };
  }

  test("a coluna que também é da chave primária passa pela mesma conferência", async () => {
    const { texto, avisos } = await comTabelas(
      "CREATE TABLE vendas.itens (pedido_id uuid, volume_id uuid, PRIMARY KEY (pedido_id, volume_id))",
      "CREATE TABLE vendas.cancelamentos (pedido_id uuid PRIMARY KEY)",
      "CREATE TABLE vendas.notas (nota_id uuid PRIMARY KEY)",
    );
    expect(avisos.map((aviso) => aviso.split(" ")[0])).toEqual(["vendas.cancelamentos.pedido_id", "vendas.itens.pedido_id"]);
    expect(texto).toContain('uuid volume_id PK "id de livros.volumes, sem FK"');
  });

  test("o id que o nome da coluna não explica entra na lista do que conferir no classes.md", async () => {
    const { texto, avisos } = await comTabelas("CREATE TABLE vendas.entregas (entrega_id uuid PRIMARY KEY, motorista_id uuid, rastreio_id text)");
    expect(avisos).toEqual([]);
    const [, lista] = /que o nome da coluna não explica[^\n]*\n\n([\s\S]*?)\n\n/.exec(`${texto}\n`);
    expect(lista.split("\n")).toEqual(["- `entregas.motorista_id`"]);
  });

  test("a chave estrangeira para outro schema vira um aviso", async () => {
    const { avisos } = await comTabelas("CREATE TABLE vendas.itens (id uuid PRIMARY KEY, volume_id uuid REFERENCES livros.volumes(id))");
    expect(avisos).toEqual(["vendas.itens.volume_id é chave estrangeira para livros.volumes, de outro schema. Entre módulos fica só a coluna: tire o REFERENCES (regra 4 do AGENTS.md)."]);
  });

  test("o nome só vale com o tipo da chave, e cada palavra pode estar no plural", async () => {
    const { avisos } = await comTabelas(
      "CREATE TABLE vendas.notas_fiscais (id uuid PRIMARY KEY, pedido_externo_id text)",
      "CREATE TABLE vendas.perfis (id uuid PRIMARY KEY, nota_fiscal_id uuid)",
      "CREATE TABLE vendas.contas (id uuid PRIMARY KEY, perfil_id uuid)",
    );
    expect(avisos.map((aviso) => aviso.split(" ")[0])).toEqual(["vendas.contas.perfil_id", "vendas.perfis.nota_fiscal_id"]);
  });

  test("o índice único diz que é uma só, e a chave de duas colunas é uma linha", async () => {
    const { linhas } = await comTabelas(
      "CREATE TABLE vendas.itens (pedido_id uuid REFERENCES vendas.pedidos(id), numero int, PRIMARY KEY (pedido_id, numero))",
      "CREATE TABLE vendas.notas (id uuid PRIMARY KEY, pedido_id uuid NOT NULL REFERENCES vendas.pedidos(id))",
      "CREATE UNIQUE INDEX ON vendas.notas (pedido_id)",
      "CREATE TABLE vendas.trocas (id uuid PRIMARY KEY, pedido_id uuid NOT NULL, numero int NOT NULL, FOREIGN KEY (pedido_id, numero) REFERENCES vendas.itens(pedido_id, numero))",
    );
    expect(linhas).toEqual(["pedidos ||--o{ itens : pedido_id", "pedidos ||--o| notas : pedido_id", 'itens ||--o{ trocas : "pedido_id, numero"']);
  });

  test("o evento_id de um módulo não é tomado pelo id da tabela da auditoria, que é da base", () => {
    const { texto, avisos } = escreverBanco(tabelas);
    expect(texto).toContain("    uuid evento_id\n");
    expect(texto).not.toContain("auditoria.eventos");
    expect(avisos.join()).not.toContain("evento_id");
  });

  test("os módulos vêm primeiro, a base do sistema no fim, e o controle das migrations fica de fora", () => {
    const { texto } = escreverBanco(tabelas);
    expect([...texto.matchAll(/^## (.*)$/gm)].map(([, schema]) => schema)).toEqual(["balcao", "livros", "recados", "auth", "auditoria"]);
    expect(texto).toMatch(/^# Modelo do banco\n\n<!-- Gerado pelo comando npm run banco, a partir de contracts\/db\/migrations\./);
  });
});
