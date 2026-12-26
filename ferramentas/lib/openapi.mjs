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
 *   publica: boolean, parametros: { nome: string, onde: "path" | "query", uuid: boolean, obrigatorio: boolean }[] } | null}
 */
export function acharOperacao(contrato, operationId) {
  for (const [caminho, item] of Object.entries(contrato.paths ?? {})) {
    for (const metodo of METODOS) {
      const operacao = item[metodo];
      if (operacao?.operationId !== operationId) continue;
      const status = Object.keys(operacao.responses ?? {}).find((codigo) => /^2\d\d$/.test(codigo));
      const parametros = [...(item.parameters ?? []), ...(operacao.parameters ?? [])]
        .filter((p) => p.in === "path" || p.in === "query")
        .map((p) => ({ nome: p.name, onde: p.in, uuid: p.schema?.format === "uuid", obrigatorio: p.required === true }));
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
    : `O contrato não tem a operação ${operationId}, e no curso o contrato vem antes do código (atividade 07).\n` +
        `Declare-a em contracts/openapi/paths/${modulo}.yaml, ligue a rota em contracts/openapi/openapi.yaml e rode de novo.\n` +
        `Se esta fatia não tem rota, porque reage a um evento de outro módulo, use --sem-rota.`;
}
