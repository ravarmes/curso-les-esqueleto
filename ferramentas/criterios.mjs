// npm run criterios: todo critério [n.n] das histórias implementadas aparece no nome de um teste que roda?
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { criteriosNosTestes, lerCriterios } from "./lib/criterios.mjs";
import { comando, RAIZ, relativo } from "./lib/projeto.mjs";

/** @returns {{ linhas: string[], falhas: string[], avisos: string[], total: number, cobertos: number }} */
export function conferirCriterios(raiz = RAIZ) {
  const falhas = [];
  const avisos = [];
  const linhas = [];
  const citados = new Map();
  let total = 0;
  let cobertos = 0;

  for (const arquivo of arquivosDeTeste(raiz)) {
    const lido = criteriosNosTestes(readFileSync(arquivo, "utf8"), relativo(arquivo, raiz));
    avisos.push(...lido.avisos);
    for (const [spec, ids] of lido.porSpec) {
      if (!citados.has(spec)) citados.set(spec, new Set());
      for (const id of ids) citados.get(spec).add(id);
    }
  }

  const pastaDasSpecs = join(raiz, "specs");
  const pastas = existsSync(pastaDasSpecs)
    ? readdirSync(pastaDasSpecs, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()
    : [];
  const numeros = new Set();
  for (const pasta of pastas) {
    const numero = /^(\d{3})-/.exec(pasta)?.[1];
    const arquivo = join(pastaDasSpecs, pasta, "spec.md");
    if (!numero) {
      falhas.push(`specs/${pasta}: o nome da pasta começa com três dígitos, como 002-circulacao`);
      continue;
    }
    if (numeros.has(numero)) falhas.push(`specs/${pasta}: já existe outra spec com o número ${numero}`);
    numeros.add(numero);
    if (!existsSync(arquivo)) {
      avisos.push(`specs/${pasta}: ainda não tem spec.md`);
      continue;
    }

    const { historias, erros } = lerCriterios(readFileSync(arquivo, "utf8"));
    falhas.push(...erros.map((erro) => `specs/${pasta}/spec.md, ${erro}`));
    const nosTestes = citados.get(numero) ?? new Set();
    const existentes = new Set(historias.flatMap((h) => h.criterios.map((c) => c.id)));
    for (const id of nosTestes) {
      if (!existentes.has(id)) avisos.push(`spec ${numero}: um teste cita [${id}], que não existe na spec`);
    }

    let daSpec = 0;
    let comTeste = 0;
    let deTela = 0;
    for (const historia of historias) {
      const testaveis = historia.criterios.filter((c) => !c.tela);
      const semTeste = testaveis.filter((c) => !nosTestes.has(c.id));
      if (historia.situacao === "Implementada") {
        daSpec += testaveis.length;
        comTeste += testaveis.length - semTeste.length;
        deTela += historia.criterios.length - testaveis.length;
        falhas.push(...semTeste.map((c) => `spec ${numero}: nenhum teste cita o critério [${c.id}] (specs/${pasta}/spec.md, linha ${c.linha})`));
      } else if (historia.situacao === "Especificada" && testaveis.length > 0 && semTeste.length === 0) {
        avisos.push(`spec ${numero}: a história ${historia.numero} já tem todos os testes; se estiver pronta, marque como Implementada`);
      }
    }
    total += daSpec;
    cobertos += comTeste;
    const implementadas = historias.filter((h) => h.situacao === "Implementada").length;
    linhas.push(
      `spec ${numero}: ${implementadas} de ${historias.length} histórias implementadas, ${comTeste} de ${daSpec} critérios com teste` +
        (deTela > 0 ? `, ${deTela} de tela` : ""),
    );
  }
  for (const numero of citados.keys()) {
    if (!numeros.has(numero)) avisos.push(`os testes citam a spec ${numero}, que não existe em specs/`);
  }
  return { linhas, falhas, avisos, total, cobertos };
}

/** Os mesmos arquivos que o Vitest roda (vitest.config.ts). */
function arquivosDeTeste(raiz) {
  const achados = [];
  const percorrer = (pasta) => {
    if (!existsSync(pasta)) return;
    for (const entrada of readdirSync(pasta, { withFileTypes: true })) {
      if (["node_modules", "dist"].includes(entrada.name)) continue;
      const caminho = join(pasta, entrada.name);
      if (entrada.isDirectory()) percorrer(caminho);
      else if (/\.test\.tsx?$/.test(entrada.name)) achados.push(caminho);
    }
  };
  percorrer(join(raiz, "packages"));
  percorrer(join(raiz, "apps"));
  return achados;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  await comando(async () => {
    const { linhas, falhas, avisos } = conferirCriterios();
    for (const linha of linhas) console.log(linha);
    if (linhas.length === 0 && falhas.length === 0) console.log("Nenhuma spec em specs/ ainda (atividade 08).");
    for (const aviso of avisos) console.log(`aviso: ${aviso}`);
    for (const falha of falhas) console.error(`falta: ${falha}`);
    return falhas.length > 0 ? 1 : 0;
  });
}
