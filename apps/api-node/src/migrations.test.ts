// npm test -- migrations: o SQL de contracts/db/migrations roda, em ordem, num banco vazio? A falha diz o arquivo e o erro.
// E o que ele criou respeita as fronteiras? Vale para os módulos que você criar, sem mudar nada aqui.
import { resolve } from "node:path";
import { openMigratedDatabase } from "@projeto/core";
import { sql } from "kysely";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

describe("migrations num banco vazio", () => {
  let managed: Awaited<ReturnType<typeof openMigratedDatabase>>;

  beforeAll(async () => {
    const migrationsDir = resolve(import.meta.dirname, "../../../contracts/db/migrations");
    managed = await openMigratedDatabase({ databaseUrl: "pglite://memory", migrationsDir });
  });

  afterAll(async () => {
    await managed?.close();
  });

  test("a role de cada módulo só alcança as tabelas do próprio schema, e só um módulo lê a auditoria", async () => {
    const { rows } = await sql<{ alcance: string }>`
      SELECT r.rolname || ' pode ' || p.permissao || ' em ' || n.nspname || '.' || c.relname AS alcance
      FROM pg_roles r
      CROSS JOIN pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      CROSS JOIN unnest(ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE']) AS p(permissao)
      WHERE starts_with(r.rolname, 'mod_')
        AND c.relkind IN ('r', 'p', 'v', 'm')
        AND NOT starts_with(n.nspname, 'pg_') AND n.nspname <> 'information_schema'
        AND n.nspname <> substr(r.rolname, 5)
        AND NOT (n.nspname = 'auditoria' AND c.relname = 'eventos' AND p.permissao = 'INSERT')
        -- A permissão pode ser da tabela inteira ou de uma coluna só: SELECT (id, titulo) também atravessa a fronteira.
        AND CASE WHEN p.permissao = 'DELETE' THEN has_table_privilege(r.oid, c.oid, 'DELETE')
                 ELSE has_any_column_privilege(r.oid, c.oid, p.permissao) END
      ORDER BY 1`.execute(managed.db);
    // A tela de histórico, se houver uma, lê a trilha: só o módulo dela, e só para ler.
    const leitores = rows.filter(({ alcance }) => alcance.endsWith(" pode SELECT em auditoria.eventos"));
    expect(rows.filter((linha) => leitores.length > 1 || linha !== leitores[0]).map(({ alcance }) => alcance)).toEqual([]);
  });

  test("nenhuma visão de um schema lê a tabela de outro: ela daria a volta na permissão", async () => {
    const { rows } = await sql<{ visao: string }>`
      SELECT DISTINCT de.nspname || '.' || v.relname || ' lê ' || para.nspname || '.' || t.relname AS visao
      FROM pg_rewrite w
      JOIN pg_class v ON v.oid = w.ev_class
      JOIN pg_namespace de ON de.oid = v.relnamespace
      JOIN pg_depend d ON d.classid = 'pg_rewrite'::regclass AND d.objid = w.oid AND d.refclassid = 'pg_class'::regclass
      JOIN pg_class t ON t.oid = d.refobjid
      JOIN pg_namespace para ON para.oid = t.relnamespace
      WHERE v.relkind IN ('v', 'm') AND de.nspname <> para.nspname
        AND NOT starts_with(de.nspname, 'pg_') AND de.nspname <> 'information_schema'
        AND NOT starts_with(para.nspname, 'pg_') AND para.nspname <> 'information_schema'
      ORDER BY 1`.execute(managed.db);
    expect(rows.map(({ visao }) => visao)).toEqual([]);
  });

  test("nenhuma chave estrangeira sai de um schema para outro: a referência é só o id", async () => {
    const { rows } = await sql<{ chave: string }>`
      SELECT f.conname || ': ' || de.nspname || '.' || a.relname || ' aponta para ' || para.nspname || '.' || b.relname AS chave
      FROM pg_constraint f
      JOIN pg_class a ON a.oid = f.conrelid
      JOIN pg_namespace de ON de.oid = a.relnamespace
      JOIN pg_class b ON b.oid = f.confrelid
      JOIN pg_namespace para ON para.oid = b.relnamespace
      WHERE f.contype = 'f' AND de.nspname <> para.nspname
      ORDER BY 1`.execute(managed.db);
    expect(rows.map(({ chave }) => chave)).toEqual([]);
  });
});
