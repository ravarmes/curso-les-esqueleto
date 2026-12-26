// npm run verificar: os três portões do curso (testes, tipos e fronteiras) e duas conferências (contrato e critérios).
// Segue até o fim mesmo quando algo falha, e termina com uma tabela em Markdown para colar no pull request.
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { conferirCriterios } from "./criterios.mjs";
import { comando, programa, RAIZ, rodar } from "./lib/projeto.mjs";

await comando(async () => {
  const testes = await rodarTestes();
  console.log("Conferindo tipos, fronteiras, contrato e critérios...\n");
  const [tipos, fronteiras, contrato] = await Promise.all([
    portao("Tipos", [programa("typescript", "tsc"), "-p", "tsconfig.typecheck.json", "--pretty", "false"], () => "sem erro"),
    portao(
      "Fronteiras",
      [programa("dependency-cruiser", "depcruise"), "--config", ".dependency-cruiser.cjs", "packages", "apps"],
      (saida) => `${/\((\d+) modules/.exec(saida)?.[1] ?? "?"} arquivos, nenhuma violação`,
    ),
    portao("Contrato", [programa("@redocly/cli", "redocly"), "lint"], () => "OpenAPI válido"),
  ]);
  const resultados = [testes, tipos, fronteiras, contrato, criterios()];

  for (const { nome, ok, saida } of resultados) {
    if (!ok && saida) console.log(`--- ${nome} ---\n${saida.trim()}\n`);
  }
  console.log("| Conferência | Situação | Resultado |\n|---|---|---|");
  for (const { nome, ok, resumo } of resultados) console.log(`| ${nome} | ${ok ? "ok" : "FALHOU"} | ${resumo} |`);

  const falhas = resultados.filter((r) => !r.ok).map((r) => r.nome.toLowerCase());
  console.log(falhas.length === 0 ? "\nTudo verde." : `\nFalhou: ${falhas.join(", ")}.`);
  avisarDoQueFaltaCompletar();
  return falhas.length === 0 ? 0 : 1;
});

async function rodarTestes() {
  const pasta = mkdtempSync(join(tmpdir(), "verificar-"));
  const relatorio = join(pasta, "testes.json");
  try {
    const args = [programa("vitest"), "run", "--reporter=default", "--reporter=json", `--outputFile.json=${relatorio}`];
    const { codigo } = await rodar(args, { mostrar: true });
    if (!existsSync(relatorio)) return { nome: "Testes", ok: false, resumo: "o Vitest não chegou a rodar", saida: "" };
    const { numPassedTests, numFailedTests, numPendingTests, numTodoTests } = JSON.parse(readFileSync(relatorio, "utf8"));
    const pulados = numPendingTests + numTodoTests;
    const partes = [`${numPassedTests} passaram`];
    if (numFailedTests > 0) partes.push(`${numFailedTests} falharam`);
    if (pulados > 0) partes.push(`${pulados} pulados`);
    return { nome: "Testes", ok: codigo === 0, resumo: partes.join(", "), saida: "" };
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
}

async function portao(nome, args, resumir) {
  const { codigo, saida } = await rodar(args, { env: { REDOCLY_SUPPRESS_UPDATE_NOTICE: "true", REDOCLY_TELEMETRY: "off" } });
  return { nome, ok: codigo === 0, resumo: codigo === 0 ? resumir(saida) : "veja a saída acima", saida };
}

function criterios() {
  const { falhas, avisos, total, cobertos } = conferirCriterios();
  for (const aviso of avisos) console.log(`aviso: ${aviso}`);
  return {
    nome: "Critérios",
    ok: falhas.length === 0,
    resumo: `${cobertos} de ${total} com teste`,
    saida: falhas.join("\n"),
  };
}

function avisarDoQueFaltaCompletar() {
  const arquivo = join(RAIZ, "AGENTS.md");
  if (!existsSync(arquivo)) return;
  const marcas = readFileSync(arquivo, "utf8").split("[completar").length - 1;
  if (marcas > 0) {
    console.log(`\nAviso: o AGENTS.md ainda tem ${marcas} ${marcas === 1 ? "parte" : "partes"} por completar (procure por "[completar").`);
  }
}
