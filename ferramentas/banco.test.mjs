import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { openMigratedDatabase } from "@projeto/core";
import { sql } from "kysely";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { escreverBanco, lerTabelas, modeloParaOCase } from "./lib/banco.mjs";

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
    // Com a identidade da API, que não lê a tabela de nenhum módulo: é assim que o comando recebe o banco
    await sql`SET ROLE app`.execute(banco.db);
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

  test("o que vai para o IACASE: só os módulos, com a chave estrangeira separada do id que é só uma coluna", () => {
    const { tables } = modeloParaOCase(tabelas, (schema) => (schema === "balcao" ? "Balcão" : undefined));
    expect(tables.map(({ schema, name }) => `${schema}.${name}`)).toEqual([
      "balcao.cancelamentos", "balcao.emprestimos", "balcao.exemplares", "balcao.reservas", "livros.volumes", "recados.envios",
    ]);
    const colunaDe = (tabela, coluna) => tables.find(({ name }) => name === tabela).columns.find(({ name }) => name === coluna);
    expect(tables.map(({ context }) => context)).toEqual(["Balcão", "Balcão", "Balcão", "Balcão", undefined, undefined]);
    expect(colunaDe("emprestimos", "exemplar_id")).toMatchObject({ type: "uuid", required: true, references: { schema: "balcao", table: "exemplares", unique: false } });
    expect(colunaDe("cancelamentos", "emprestimo_id")).toMatchObject({ primaryKey: true, references: { table: "emprestimos", unique: true } });
    expect(colunaDe("exemplares", "volume_id")).toEqual({ name: "volume_id", type: "uuid", required: true, identifies: { schema: "livros", table: "volumes" } });
    expect(colunaDe("envios", "evento_id")).toEqual({ name: "evento_id", type: "uuid", required: true });
    expect(colunaDe("emprestimos", "id")).toEqual({ name: "id", type: "uuid", required: true, primaryKey: true });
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
      const lidas = (await lerTabelas(banco.db)).filter(({ schema }) => ["vendas", "livros"].includes(schema));
      lido = { ...escreverBanco(lidas), paraOCase: modeloParaOCase(lidas).tables };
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

  test("o que cada tabela garante: a coluna que aceita nulo, as regras como a pessoa as escreveu e as linhas do primeiro dia", async () => {
    const { texto, paraOCase } = await comTabelas(
      `CREATE TABLE vendas.cupons (
        id uuid PRIMARY KEY, codigo varchar(20) NOT NULL UNIQUE, situacao text NOT NULL, desconto numeric(5,2) NOT NULL, usado_em timestamptz, usado_por text,
        CHECK (btrim(codigo) <> ''),
        CONSTRAINT rn04_desconto_ate_metade CHECK (desconto > 0 AND desconto <= 50),
        CHECK (situacao IN ('aberto', 'usado')))`,
      "CREATE TYPE vendas.turno AS ENUM ('manha', 'noite')",
      `CREATE TABLE vendas.lojas (id uuid PRIMARY KEY, nome varchar(80) NOT NULL, email text NOT NULL, abre time NOT NULL, turno vendas.turno NOT NULL,
        CONSTRAINT rn07_email CHECK (email LIKE '%@%' AND email NOT ILIKE '% %'),
        CONSTRAINT rn08_abre CHECK (abre >= '08:00'::time AND turno <> 'noite'))`,
      "CREATE UNIQUE INDEX rn09_nome ON vendas.lojas (lower(nome))",
      "CREATE EXTENSION IF NOT EXISTS btree_gist",
      `CREATE TABLE vendas.plantoes (id uuid PRIMARY KEY, loja_id text NOT NULL, inicio timestamptz NOT NULL, fim timestamptz NOT NULL, cancelado boolean NOT NULL,
        CONSTRAINT rn06_um_por_vez EXCLUDE USING gist (loja_id WITH =, tstzrange(inicio, fim, '[)') WITH &&) WHERE (NOT cancelado))`,
      "CREATE UNIQUE INDEX rn05_um_aberto_por_pessoa ON vendas.cupons (usado_por) WHERE situacao = 'aberto'",
      "INSERT INTO vendas.cupons (id, codigo, situacao, desconto) VALUES (gen_random_uuid(), 'A', 'usado', 10), (gen_random_uuid(), 'B', 'usado', 10)",
    );
    const [, garantias] = /## vendas\n[\s\S]*?O que cada tabela garante:\n\n([\s\S]*?)\n(?:\n|$)/.exec(texto);
    const regras = [
      { text: "situacao IN ('aberto', 'usado')" },
      { name: "rn04_desconto_ate_metade", text: "desconto > 0 AND desconto <= 50" },
      { text: "codigo não se repete" },
      { text: "codigo não fica em branco" },
      { name: "rn05_um_aberto_por_pessoa", text: "usado_por não se repete, quando situacao = 'aberto'" },
    ];
    const cupons = paraOCase.find(({ name }) => name === "cupons");
    expect(cupons.initialRows).toBe(2);
    expect(cupons.rules).toHaveLength(regras.length);
    expect(cupons.rules).toEqual(expect.arrayContaining(regras));
    expect(garantias.split("\n").slice(0, 1)).toEqual(["- `cupons`: aceitam nulo: `usado_em`, `usado_por`; já nasce com 2 linhas; o banco exige:"]);
    for (const { name, text } of regras) expect(garantias).toContain(`\n  - ${name ? `${name}: ` : ""}\`${text}\``);
    expect(garantias).toContain("\n- `pedidos`: nenhuma coluna aceita nulo; o banco não exige nada além da chave");
    expect(paraOCase.find(({ name }) => name === "pedidos")).toMatchObject({ rules: [] });
    expect(paraOCase.find(({ name }) => name === "plantoes").rules).toEqual([
      { name: "rn06_um_por_vez", text: "duas linhas não podem ter loja_id igual e tstzrange(inicio, fim, '[)') que se cruza, quando NOT cancelado" },
    ]);
    expect(paraOCase.find(({ name }) => name === "lojas").rules.toSorted((a, b) => a.name.localeCompare(b.name))).toEqual([
      { name: "rn07_email", text: "email LIKE '%@%' AND email NOT ILIKE '% %'" },
      { name: "rn08_abre", text: "abre >= '08:00:00' AND turno <> 'noite'" },
      { name: "rn09_nome", text: "lower(nome) não se repete" },
    ]);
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
