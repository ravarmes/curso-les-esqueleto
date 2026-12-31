// npm run verificar: os três portões do curso (testes, tipos e fronteiras) e duas conferências (contrato e critérios).
// Segue até o fim mesmo quando algo falha, e termina com uma tabela em Markdown para colar no pull request.
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { conferirCriterios } from "./criterios.mjs";
import { criteriosQuePassaram } from "./lib/criterios.mjs";
import { oQueFaltaNoAgentsMd } from "./lib/documentos.mjs";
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
  const resultados = [testes, tipos, fronteiras, contrato, criterios(testes.passaram)];

  for (const { nome, ok, saida } of resultados) {
    if (!ok && saida) console.log(`--- ${nome} ---\n${saida.trim()}\n`);
  }
  console.log("| Conferência | Situação | Resultado |\n|---|---|---|");
  for (const { nome, ok, resumo } of resultados) console.log(`| ${nome} | ${ok ? "ok" : "FALHOU"} | ${resumo} |`);

  const falhas = resultados.filter((r) => !r.ok).map((r) => r.nome.toLowerCase());
  console.log(falhas.length === 0 ? "\nTudo verde." : `\nFalhou: ${falhas.join(", ")}.`);
  const aviso = oQueFaltaNoAgentsMd(RAIZ);
  if (aviso) console.log(`\n${aviso}`);
  return falhas.length === 0 ? 0 : 1;
});

async function rodarTestes() {
  const pasta = mkdtempSync(join(tmpdir(), "verificar-"));
  const relatorio = join(pasta, "testes.json");
  try {
    // Um `.only` esquecido faria a suíte passar com um teste só.
    const args = [programa("vitest"), "run", "--allowOnly=false", "--reporter=default", "--reporter=json", `--outputFile.json=${relatorio}`];
    const { codigo } = await rodar(args, { mostrar: true });
    if (!existsSync(relatorio)) return { nome: "Testes", ok: false, resumo: "o Vitest não chegou a rodar", saida: "", passaram: new Map() };
    const lido = JSON.parse(readFileSync(relatorio, "utf8"));
    const { numPassedTests, numFailedTests, numPendingTests, numTodoTests } = lido;
    // O arquivo que quebra antes do primeiro teste, como na conexão com o banco, não conta como teste que falhou.
    const quebrados = lido.testResults.filter((r) => r.status === "failed" && !r.assertionResults.some((t) => t.status === "failed"));
    const pulados = numPendingTests + numTodoTests;
    const partes = [`${numPassedTests} passaram`];
    if (numFailedTests > 0) partes.push(`${numFailedTests} falharam`);
    if (quebrados.length > 0) partes.push(`${quebrados.length} ${quebrados.length === 1 ? "arquivo não chegou" : "arquivos não chegaram"} a rodar`);
    if (pulados > 0) partes.push(`${pulados} pulados`);
    return { nome: "Testes", ok: codigo === 0, resumo: partes.join(", "), saida: "", passaram: criteriosQuePassaram(lido) };
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
}

async function portao(nome, args, resumir) {
  const { codigo, saida } = await rodar(args, { env: { REDOCLY_SUPPRESS_UPDATE_NOTICE: "true", REDOCLY_TELEMETRY: "off" } });
  return { nome, ok: codigo === 0, resumo: codigo === 0 ? resumir(saida) : "veja a saída acima", saida };
}

function criterios(passaram) {
  const { falhas, avisos, total, cobertos, aFazer, aFazerComTeste } = conferirCriterios(RAIZ, passaram);
  for (const aviso of avisos) console.log(`aviso: ${aviso}`);
  return {
    nome: "Critérios",
    ok: falhas.length === 0,
    resumo:
      total === 0 && aFazer > 0
        ? `nenhum caso de uso Implementada ainda; nos outros, ${aFazerComTeste} de ${aFazer} com teste`
        : `${cobertos} de ${total} com teste${aFazer > 0 ? ` nos casos de uso Implementada; nos outros, ${aFazerComTeste} de ${aFazer}` : ""}`,
    saida: falhas.join("\n"),
  };
}
