// O modelo do banco: lê as tabelas de um banco com as migrations aplicadas e escreve docs/analise/banco.md, com um diagrama por schema.
// Leva as mesmas tabelas ao projeto do VargasCode IACASE. Quem usa: npm run banco. É aqui que se vê qual `id` é chave estrangeira e qual é só uma coluna, porque a tabela dele é de outro módulo.
import { sql } from "kysely";
import { pluraisDe } from "./atributos.mjs";

export const GERADO_DAS_MIGRATIONS = "<!-- Gerado pelo comando npm run banco, a partir de contracts/db/migrations.";
/** O login e a auditoria são da base do sistema, e não de um módulo: ficam no fim. O `meta` é só o controle das migrations. */
const DA_BASE = ["auth", "auditoria"];
const TIPOS = { "timestamp with time zone": "timestamptz", "timestamp without time zone": "timestamp", "character varying": "varchar", "double precision": "float8" };

/**
 * @typedef {{ nome: string, tipo: string, obrigatoria: boolean, chave: boolean, aponta: { schema: string, tabela: string, restricao: string, unica: boolean } | null }} Coluna
 * @typedef {{ nome: string | null, texto: string }} Regra o que o banco exige de cada linha; o nome só quando alguém o escreveu
 * @returns {Promise<{ schema: string, tabela: string, colunas: Coluna[], regras: Regra[], linhas: number }[]>}
 */
export async function lerTabelas(db) {
  const { rows } = await sql`
    SELECT n.nspname AS schema, t.relname AS tabela, a.attname AS nome, format_type(a.atttypid, NULL) AS tipo, a.attnotnull AS obrigatoria,
      EXISTS (SELECT 1 FROM pg_constraint k WHERE k.conrelid = t.oid AND k.contype = 'p' AND a.attnum = ANY (k.conkey)) AS chave, f.aponta
    FROM pg_class t
    JOIN pg_namespace n ON n.oid = t.relnamespace
    JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum > 0 AND NOT a.attisdropped
    LEFT JOIN LATERAL (
      -- Única: a tabela tem uma chave ou um índice único que cabe nas colunas da chave estrangeira. Então, cada linha de lá tem no máximo uma daqui.
      SELECT json_build_object('schema', pn.nspname, 'tabela', p.relname, 'restricao', k.conname, 'unica', EXISTS (
        SELECT 1 FROM pg_index i WHERE i.indrelid = t.oid AND i.indisunique AND i.indpred IS NULL AND i.indexprs IS NULL
          AND (string_to_array(i.indkey::text, ' ')::int2[])[1:i.indnkeyatts] <@ k.conkey)) AS aponta
      FROM pg_constraint k JOIN pg_class p ON p.oid = k.confrelid JOIN pg_namespace pn ON pn.oid = p.relnamespace
      WHERE k.conrelid = t.oid AND k.contype = 'f' AND a.attnum = ANY (k.conkey)
      ORDER BY k.conname LIMIT 1
    ) f ON true
    WHERE t.relkind IN ('r', 'p') AND NOT starts_with(n.nspname, 'pg_') AND n.nspname NOT IN ('information_schema', 'meta')
    ORDER BY n.nspname, t.relname, a.attnum`.execute(db);
  const tabelas = new Map();
  for (const { schema, tabela, ...coluna } of rows) {
    const chave = `${schema}.${tabela}`;
    if (!tabelas.has(chave)) tabelas.set(chave, { schema, tabela, colunas: [], regras: [], linhas: 0 });
    tabelas.get(chave).colunas.push(coluna);
  }
  for (const { schema, tabela, ...regra } of await lerRegras(db)) tabelas.get(`${schema}.${tabela}`)?.regras.push(escreverRegra(tabela, regra));
  // As linhas que as migrations põem, para o sistema funcionar no primeiro dia. Quem as conta é o dono do banco: a identidade da API só lê
  // a tabela de um módulo dentro de uma fatia dele.
  await sql`RESET ROLE`.execute(db);
  for (const lida of tabelas.values()) {
    const { rows: [{ linhas }] } = await sql`SELECT count(*)::int AS linhas FROM ${sql.table(`${lida.schema}.${lida.tabela}`)}`.execute(db);
    lida.linhas = linhas;
  }
  return [...tabelas.values()];
}

/** Os CHECK, os UNIQUE e os EXCLUDE, na ordem em que foram escritos, e os índices únicos. A chave primária e a estrangeira o desenho já mostra. */
async function lerRegras(db) {
  const { rows } = await sql`
    SELECT n.nspname AS schema, t.relname AS tabela, k.conname AS nome, k.contype = 'u' AS unica, pg_get_constraintdef(k.oid, true) AS condicao,
      ARRAY(SELECT a.attname::text FROM unnest(k.conkey) WITH ORDINALITY c(num, i) JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = c.num ORDER BY c.i) AS colunas, k.oid::int8 AS ordem
    FROM pg_constraint k JOIN pg_class t ON t.oid = k.conrelid JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE k.contype IN ('c', 'u', 'x')
    UNION ALL
    SELECT n.nspname, t.relname, x.relname, true, pg_get_expr(i.indpred, i.indrelid, true),
      ARRAY(SELECT pg_get_indexdef(i.indexrelid, c, true) FROM generate_series(1, i.indnkeyatts) c), i.indexrelid::int8
    FROM pg_index i JOIN pg_class x ON x.oid = i.indexrelid JOIN pg_class t ON t.oid = i.indrelid JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE i.indisunique AND NOT i.indisprimary AND NOT EXISTS (SELECT 1 FROM pg_constraint k WHERE k.conindid = i.indexrelid)
    ORDER BY ordem`.execute(db);
  return rows;
}

function escreverRegra(tabela, { nome, unica, condicao, colunas }) {
  // O nome que o PostgreSQL inventa, como `alunos_cpf_key`, não diz nada
  const inventado = nome.startsWith(`${tabela}_`) && /_(key|check|idx|excl)\d*$/.test(nome);
  // EXCLUDE USING gist (sala_id WITH =, tstzrange(inicio, fim) WITH &&) WHERE (...)
  const [, partes, soQuando] = /^EXCLUDE USING \w+ \((.*?)\)(?: WHERE \((.*)\))?$/s.exec(condicao ?? "") ?? [];
  if (partes) {
    const juntas = condicaoLegivel(partes).replaceAll(/ WITH &&/g, " que se cruza").replaceAll(/ WITH =/g, " igual").replace(/, ([^,]*(?:\([^)]*\))?[^,]*)$/, " e $1");
    return { nome: inventado ? null : nome, texto: `duas linhas não podem ter ${juntas}${soQuando ? `, quando ${condicaoLegivel(soQuando)}` : ""}` };
  }
  const quando = unica && condicao && !/^UNIQUE\b/.test(condicao) ? `, quando ${condicaoLegivel(condicao)}` : "";
  const texto = unica ? `${colunas.map(condicaoLegivel).join(", ")} não se ${colunas.length > 1 ? "repetem juntos" : "repete"}${quando}` : condicaoLegivel(/^CHECK \((.*)\)(?: NOT VALID)?$/s.exec(condicao)?.[1] ?? condicao);
  return { nome: inventado ? null : nome, texto };
}

/** Do jeito que a pessoa escreveu na migration: sem os tipos que o PostgreSQL acrescenta, e com `IN`. */
const condicaoLegivel = (condicao) =>
  condicao
    .replaceAll(/::(?:(?:character varying|bit varying|double precision|time(?:stamp)?(?:\(\d\))? with(?:out)? time zone)|(?:"[^"]+"|\w+)(?:\.(?:"[^"]+"|\w+))?)(?:\(\d+(?:,\d+)?\))?(?:\[\])?/g, "")
    .replaceAll(/ (!?)~~(\*?) /g, (_, nao, semCaixa) => ` ${nao ? "NOT " : ""}${semCaixa ? "ILIKE" : "LIKE"} `)
    .replaceAll(/= ANY \(ARRAY\[(.*?)\]\)/g, "IN ($1)")
    .replaceAll(/<> ALL \(ARRAY\[(.*?)\]\)/g, "NOT IN ($1)")
    .replaceAll(/\s+/g, " ")
    .trim()
    .replace(/^(?:btrim|TRIM)\((?:BOTH FROM )?(\w+)\) <> ''$/, "$1 não fica em branco");

/** O texto do documento e o que chama atenção: o `id` do mesmo schema sem chave estrangeira, e a chave estrangeira que sai do schema. */
export function escreverBanco(tabelas) {
  const nomes = [...new Set(tabelas.map(({ schema }) => schema))];
  const schemas = [...nomes.filter((nome) => !DA_BASE.includes(nome)), ...DA_BASE.filter((nome) => nomes.includes(nome))];
  const semChave = tabelas.flatMap((tabela) =>
    tabela.colunas.filter((c) => !c.aponta).flatMap((coluna) => {
      const dona = donaDe(coluna, tabela, tabelas);
      // A chave da própria tabela pode levar o nome dela: pedidos.pedido_id não aponta para ninguém
      return dona && !(coluna.chave && dona === tabela) ? [{ tabela, coluna, dona }] : [];
    }),
  );
  const nomeDe = (tabela, coluna) => `${tabela.schema}.${tabela.tabela}.${coluna.nome}`;
  const avisos = [
    ...semChave
      .filter(({ tabela, dona }) => dona.schema === tabela.schema)
      .map(({ tabela, coluna, dona }) => `${nomeDe(tabela, coluna)} parece guardar o id de ${dona.schema}.${dona.tabela}, do mesmo schema, e não é chave estrangeira. Falta o REFERENCES numa migration?`),
    ...tabelas.flatMap((tabela) =>
      tabela.colunas
        .filter(({ aponta }) => aponta && aponta.schema !== tabela.schema)
        .map((coluna) => `${nomeDe(tabela, coluna)} é chave estrangeira para ${coluna.aponta.schema}.${coluna.aponta.tabela}, de outro schema. Entre módulos fica só a coluna: tire o REFERENCES (regra 4 do AGENTS.md).`),
    ),
  ];
  const partes = schemas.map((schema) => {
    const dele = tabelas.filter((tabela) => tabela.schema === schema);
    const deFora = semChave.filter(({ tabela, dona }) => tabela.schema === schema && dona.schema !== schema);
    const semDona = DA_BASE.includes(schema) ? [] : dele.flatMap((tabela) =>
      tabela.colunas.filter((c) => !c.aponta && c.tipo === "uuid" && c.nome.endsWith("_id") && !donaDe(c, tabela, tabelas)).map((c) => `- \`${tabela.tabela}.${c.nome}\``));
    return [
      `## ${schema}`,
      desenhar(dele, deFora),
      deFora.length > 0 &&
        `Identificadores de outro schema, sem chave estrangeira:\n\n${deFora.map(({ tabela, coluna, dona }) => `- \`${tabela.tabela}.${coluna.nome}\` guarda o \`id\` de \`${dona.schema}.${dona.tabela}\``).join("\n")}`,
      semDona.length > 0 && `Identificadores que o nome da coluna não explica. Procure no \`classes.md\` de que classe é cada um: se for do mesmo contexto, falta a chave estrangeira.\n\n${semDona.join("\n")}`,
      !DA_BASE.includes(schema) && `O que cada tabela garante:\n\n${dele.map(escreverGarantias).join("\n")}`,
    ].filter(Boolean).join("\n\n");
  });
  const texto = `# Modelo do banco

${GERADO_DAS_MIGRATIONS}
     Não edite: mude o banco numa migration nova e rode o comando de novo. -->

Um diagrama por schema, que é o banco de um módulo. \`PK\` é a chave primária e \`FK\`, a chave estrangeira. A chave estrangeira só existe
dentro do schema: o \`id\` que vem de outro módulo é uma coluna comum. Quando o nome da coluna deixa reconhecer a
tabela, como em \`obra_id\` e \`obras\`, a nota ao lado diz de quem é.

${partes.join("\n\n")}
`;
  return { texto, avisos };
}

/** O que o desenho não mostra: a coluna que aceita nulo, o que o banco exige e o que já nasce com linhas. */
function escreverGarantias({ tabela, colunas, regras, linhas }) {
  const nulas = colunas.filter(({ obrigatoria, chave }) => !obrigatoria && !chave).map(({ nome }) => `\`${nome}\``);
  const partes = [
    nulas.length > 0 ? `${nulas.length === 1 ? "aceita" : "aceitam"} nulo: ${nulas.join(", ")}` : "nenhuma coluna aceita nulo",
    linhas > 0 && `já nasce com ${linhas} ${linhas === 1 ? "linha" : "linhas"}`,
    regras.length > 0 ? "o banco exige:" : "o banco não exige nada além da chave",
  ].filter(Boolean);
  return [`- \`${tabela}\`: ${partes.join("; ")}`, ...regras.map(({ nome, texto }) => `  - ${nome ? `${nome}: ` : ""}\`${texto}\``)].join("\n");
}

/**
 * As tabelas dos módulos, como o VargasCode IACASE as desenha em Modelo do Banco. As da base (login e auditoria) ficam de fora, a não ser que o
 * projeto tenha um contexto com esse nome. `references` é a chave estrangeira; `identifies`, o `id` que não é chave estrangeira, quando o nome da coluna diz de que tabela é.
 */
export function modeloParaOCase(tabelas, contextoDoSchema = () => undefined) {
  return {
    tables: tabelas.filter(({ schema }) => !DA_BASE.includes(schema) || contextoDoSchema(schema)).map((tabela) => ({
      schema: tabela.schema,
      ...(contextoDoSchema(tabela.schema) ? { context: contextoDoSchema(tabela.schema) } : {}),
      name: tabela.tabela,
      columns: tabela.colunas.map((coluna) => {
        const dona = coluna.aponta ? undefined : donaDe(coluna, tabela, tabelas);
        const deOutra = dona && !(coluna.chave && dona === tabela);
        return {
          name: coluna.nome,
          type: TIPOS[coluna.tipo] ?? coluna.tipo,
          required: coluna.obrigatoria,
          ...(coluna.chave ? { primaryKey: true } : {}),
          ...(coluna.aponta ? { references: { schema: coluna.aponta.schema, table: coluna.aponta.tabela, constraint: coluna.aponta.restricao, unique: coluna.aponta.unica } } : {}),
          ...(deOutra ? { identifies: { schema: dona.schema, table: dona.tabela } } : {}),
        };
      }),
      rules: tabela.regras.map(({ nome, texto }) => ({ ...(nome ? { name: nome } : {}), text: texto })),
      ...(tabela.linhas > 0 ? { initialRows: tabela.linhas } : {}),
    })),
  };
}

function desenhar(tabelas, deFora) {
  const notaDe = (tabela, coluna) => {
    const achada = deFora.find((f) => f.tabela === tabela && f.coluna === coluna);
    return achada ? ` "id de ${achada.dona.schema}.${achada.dona.tabela}, sem FK"` : "";
  };
  const caixas = tabelas.flatMap((tabela) => [
    `${tabela.tabela} {`,
    ...tabela.colunas.map((c) => `  ${tipoDe(c.tipo)} ${c.nome}${marcas(c)}${notaDe(tabela, c)}`),
    "}",
  ]);
  // Do lado da tabela apontada: uma, ou nenhuma quando a coluna aceita nulo. Do lado de quem guarda: muitas, ou uma quando a coluna não se repete.
  // A chave estrangeira de duas colunas é uma linha só.
  const linhas = tabelas.flatMap((tabela) => {
    const internas = tabela.colunas.filter((c) => c.aponta?.schema === tabela.schema);
    return [...new Set(internas.map((c) => c.aponta.restricao))].map((restricao) => {
      const colunas = internas.filter((c) => c.aponta.restricao === restricao);
      const { tabela: apontada, unica } = colunas[0].aponta;
      const nomes = colunas.map((c) => c.nome).join(", ");
      return `${apontada} ${colunas.every((c) => c.obrigatoria) ? "||" : "|o"}--${unica ? "o|" : "o{"} ${tabela.tabela} : ${colunas.length > 1 ? `"${nomes}"` : nomes}`;
    });
  });
  return ["```mermaid", "erDiagram", ...[...caixas, ...linhas].map((linha) => `  ${linha}`), "```"].join("\n");
}

const marcas = ({ chave, aponta }) => (chave || aponta ? ` ${[chave && "PK", aponta && "FK"].filter(Boolean).join(", ")}` : "");
/** O Mermaid só aceita letra, número, traço, sublinhado, parênteses e colchetes no tipo. */
const tipoDe = (tipo) => (TIPOS[tipo] ?? tipo).replaceAll(/[^\w()[\]-]/g, "_");

/**
 * A tabela de que a coluna guarda o `id`, pelo nome: `obra_id` é de `obras` e `exemplar_atribuido_id`, de `exemplares`. O nome mais
 * comprido vence, e o schema da própria tabela vem antes dos outros. O tipo tem de ser o da chave: um `pedido_externo_id` de texto é o número
 * que outro sistema deu, e não o `id` de `pedidos`. As tabelas da base não são donas de coluna de módulo: o `evento_id`
 * de um aviso é o do evento que o módulo publicou, e não o de `auditoria.eventos`.
 */
function donaDe(coluna, tabela, tabelas) {
  const palavras = /^(.+)_id$/.exec(coluna.nome)?.[1].split("_");
  if (!palavras) return undefined;
  const temEssaChave = (outra) => outra.colunas.some((c) => c.chave && c.tipo === coluna.tipo);
  const candidatas = tabelas.filter((outra) => (outra.schema === tabela.schema || !DA_BASE.includes(outra.schema)) && temEssaChave(outra));
  const emOrdem = candidatas.sort((a, b) => (b.schema === tabela.schema) - (a.schema === tabela.schema));
  for (let quantas = palavras.length; quantas > 0; quantas--) {
    const dona = emOrdem.find(({ tabela: nome }) => {
      const doNome = nome.split("_");
      return doNome.length === quantas && doNome.every((palavra, i) => pluraisDe(palavras[i]).includes(palavra));
    });
    if (dona) return dona;
  }
  return undefined;
}
