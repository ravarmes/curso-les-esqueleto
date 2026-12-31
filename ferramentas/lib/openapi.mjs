// Procura uma operação no contrato pelo operationId. O Redocly resolve os `$ref`, então basta ler o JSON que ele gera.
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ErroDeUso, programa, RAIZ, rodar } from "./projeto.mjs";

const METODOS = ["get", "post", "put", "patch", "delete"];

export async function lerContrato(raiz = RAIZ) {
  const pasta = mkdtempSync(join(tmpdir(), "contrato-"));
  const arquivo = join(pasta, "openapi.json");
  try {
    const { codigo, saida } = await rodar(
      [programa("@redocly/cli", "redocly", raiz), "bundle", "projeto", "--dereferenced", "--ext", "json", "--output", arquivo],
      { raiz, env: { REDOCLY_SUPPRESS_UPDATE_NOTICE: "true", REDOCLY_TELEMETRY: "off" } },
    );
    if (codigo !== 0 || !existsSync(arquivo)) {
      throw new ErroDeUso(`O contrato em contracts/openapi/ tem um erro. Corrija-o antes (npm run contract:lint).\n\n${saida.trim()}`);
    }
    return JSON.parse(readFileSync(arquivo, "utf8"));
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
}

/**
 * @returns {{ metodo: string, caminho: string, status: number, temCorpo: boolean, temResposta: boolean,
 *   publica: boolean, parametros: ReturnType<typeof lerParametro>[] } | null}
 */
export function acharOperacao(contrato, operationId) {
  for (const [caminho, item] of Object.entries(contrato.paths ?? {})) {
    for (const metodo of METODOS) {
      const operacao = item[metodo];
      if (operacao?.operationId !== operationId) continue;
      const status = Object.keys(operacao.responses ?? {}).find((codigo) => /^2\d\d$/.test(codigo));
      const parametros = [...(item.parameters ?? []), ...(operacao.parameters ?? [])]
        .filter((p) => p.in === "path" || p.in === "query")
        .map(lerParametro);
      return {
        metodo,
        caminho,
        status: Number(status ?? 200),
        temCorpo: operacao.requestBody !== undefined,
        temResposta: operacao.responses?.[status]?.content !== undefined,
        publica: (operacao.security ?? contrato.security)?.length === 0,
        parametros,
      };
    }
  }
  return null;
}

const FORMATOS = {
  uuid: { zod: "IdSchema", exemplo: "0193b2c0-0000-7000-8000-000000000001" },
  date: { zod: "DateOnlySchema", exemplo: "2027-03-01" },
  "date-time": { zod: "TimestampSchema", exemplo: "2027-03-01T12:00:00Z" },
};
const SEM_TRADUCAO = ["allOf", "anyOf", "oneOf", "not", "const"];

/** O que o contrato diz de um parâmetro: o esquema Zod, um valor que ele aceita e os limites que ficaram sem tradução. */
export function lerParametro({ name: nome, in: onde, required, schema = {}, example }) {
  const obrigatorio = required === true;
  const { zod, exemplo, converte } = traduzir(nome, onde, schema);
  const declarado = example ?? schema.example ?? schema.examples?.[0];
  // O default do Zod é o valor que sai do esquema: número e booleano só onde ele converte; no resto, texto.
  const padrao = schema.default ?? undefined;
  const ausente = obrigatorio ? "" : padrao === undefined ? ".optional()" : `.default(${JSON.stringify(converte ? padrao : String(padrao))})`;
  return {
    nome,
    onde,
    obrigatorio,
    zod: `${zod}${ausente}`,
    exemplo: declarado === undefined ? exemplo : String(declarado),
    semTraducao: [
      ...SEM_TRADUCAO.filter((chave) => schema[chave] !== undefined),
      ...(schema.type === "array" ? ["type: array"] : []),
      ...(schema.format && tipoDe(schema) === "string" && !FORMATOS[schema.format] ? [`format: ${schema.format}`] : []),
    ],
  };
}

const tipoDe = (schema) => [schema.type].flat().find((tipo) => tipo !== "null");
const limites = (pares) => pares.filter(([, valor]) => valor !== undefined).map(([nome, valor]) => `.${nome}(${valor})`).join("");

function traduzir(nome, onde, schema) {
  const tipo = tipoDe(schema);
  const opcoes = schema.enum?.filter((valor) => valor !== null).map(String);
  if (opcoes?.length > 0) {
    const numeros = tipo === "integer" || tipo === "number";
    return { zod: `z.enum([${opcoes.map((valor) => JSON.stringify(valor)).join(", ")}])${numeros ? ".transform(Number)" : ""}`, exemplo: opcoes[0], converte: numeros };
  }
  if (FORMATOS[schema.format]) return FORMATOS[schema.format];
  // z.coerce.boolean() leria "false" como verdadeiro.
  if (tipo === "boolean") return { zod: 'z.enum(["true", "false"]).transform((valor) => valor === "true")', exemplo: "true", converte: true };
  if (tipo === "integer" || tipo === "number") return numero(tipo, schema);
  return texto(nome, onde, schema);
}

function numero(tipo, { minimum, maximum, exclusiveMinimum, exclusiveMaximum, multipleOf }) {
  const regras = limites([["min", minimum], ["max", maximum], ["gt", exclusiveMinimum], ["lt", exclusiveMaximum], ["multipleOf", multipleOf]]);
  const passo = multipleOf ?? 1;
  const menor = minimum ?? exclusiveMinimum;
  const maior = maximum ?? exclusiveMaximum;
  const palpites = [1, minimum, maximum, passo, Math.ceil(menor / passo) * passo, menor + passo, maior - passo, (menor + maior) / 2];
  const serve = (n) =>
    Number.isFinite(n) && (tipo === "number" || Number.isInteger(n)) && !(n < minimum) && !(n > maximum) &&
    !(n <= exclusiveMinimum) && !(n >= exclusiveMaximum) && (multipleOf === undefined || Number.isInteger(n / multipleOf));
  const exemplo = palpites.find(serve);
  return {
    // O texto vazio para no min(1): Number("") é zero.
    zod: `z.string().trim().min(1).transform(Number).pipe(z.number()${tipo === "integer" ? ".int()" : ""}${regras})`,
    exemplo: exemplo === undefined ? null : String(exemplo),
    converte: true,
  };
}

function texto(nome, onde, { minLength, maxLength, pattern }) {
  const minimo = minLength ?? (onde === "path" ? 1 : undefined);
  return {
    zod: `z.string().trim()${limites([["min", minimo], ["max", maxLength], ["regex", pattern === undefined ? undefined : expressao(nome, pattern)]])}`,
    exemplo: pattern === undefined ? nome.padEnd(minimo ?? 0, "a").slice(0, maxLength) : null,
  };
}

/** Com a marca `u`, que o \p{L} dos acentos exige. Uma expressão mais antiga, que só vale sem ela, fica sem. */
function expressao(nome, pattern) {
  for (const marca of ["u", ""]) {
    try {
      return String(new RegExp(pattern, marca));
    } catch {
      // Tenta a próxima.
    }
  }
  throw new ErroDeUso(`O pattern do parâmetro ${nome}, no contrato, não é uma expressão regular válida: ${pattern}`);
}

/** Os pedidos da segunda rota iriam todos para a primeira? As duas no formato do Hono, com `:id`. */
export function encobre(primeira, segunda) {
  const a = primeira.caminho.split("/");
  const b = segunda.caminho.split("/");
  return (
    primeira.metodo.toLowerCase() === segunda.metodo.toLowerCase() &&
    primeira.caminho !== segunda.caminho &&
    a.length === b.length &&
    a.every((parte, i) => parte === b[i] || parte.startsWith(":"))
  );
}

/** Explica por que a operação não foi achada: não declarada, ou declarada sem ligação no openapi.yaml. */
export function porQueNaoAchou(operationId, modulo, raiz = RAIZ) {
  const pasta = join(raiz, "contracts/openapi/paths");
  const arquivo = readdirSync(pasta).find((nome) =>
    new RegExp(`^\\s*operationId:\\s*["']?${operationId}["']?\\s*$`, "m").test(readFileSync(join(pasta, nome), "utf8")),
  );
  return arquivo
    ? `A operação ${operationId} está em contracts/openapi/paths/${arquivo}, mas o openapi.yaml não aponta para ela.\n` +
        `Acrescente a rota em \`paths:\`, no arquivo contracts/openapi/openapi.yaml.`
    : `O contrato não tem a operação ${operationId}, e no curso o contrato vem antes do código (atividade 11).\n` +
        `Declare-a em contracts/openapi/paths/${modulo}.yaml, ligue a rota em contracts/openapi/openapi.yaml e rode de novo.\n` +
        `Se esta fatia não tem rota, porque reage a um evento de outro módulo, use --sem-rota.`;
}
