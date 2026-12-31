// npm run criterios: todo critério [n.n] dos casos de uso implementados aparece no nome de um teste que roda?
// Confere também se cada spec e cada documento gerado é o que sai do VargasCode IACASE.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { lerTarefas, SEM_TITULO } from "./lib/atividades.mjs";
import { codigoDe, criteriosNosTestes, lerCriterios } from "./lib/criterios.mjs";
import { comando, ehOComando, RAIZ, relativo } from "./lib/projeto.mjs";
import { conferirDocumentos, conferirSpecs } from "./lib/specs.mjs";

/**
 * `passaram`, de `criteriosQuePassaram`, vem do `npm run verificar`, que acabou de rodar os testes. Sem ele, vale o que o
 * código cita.
 * `aFazer` e `aFazerComTeste` contam os critérios dos casos de uso que ainda não estão como Implementada.
 * @returns {{ linhas: string[], falhas: string[], avisos: string[], total: number, cobertos: number, aFazer: number, aFazerComTeste: number }}
 */
export function conferirCriterios(raiz = RAIZ, passaram = null) {
  const avisos = [];
  const falhas = [...conferirSpecs(raiz), ...conferirDocumentos(raiz, avisos)];
  const linhas = [];
  const citados = new Map();
  const foraDaTela = new Set();
  let total = 0;
  let cobertos = 0;
  let aFazer = 0;
  let aFazerComTeste = 0;

  for (const arquivo of arquivosDeTeste(raiz)) {
    const lido = criteriosNosTestes(readFileSync(arquivo, "utf8"), relativo(arquivo, raiz));
    avisos.push(...lido.avisos);
    for (const [spec, ids] of lido.porSpec) {
      if (!citados.has(spec)) citados.set(spec, new Set());
      for (const id of ids) citados.get(spec).add(id);
      if (!relativo(arquivo, raiz).startsWith("apps/web/")) for (const id of ids) foraDaTela.add(`${spec} ${id}`);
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

    const { casos, erros } = lerCriterios(readFileSync(arquivo, "utf8"));
    falhas.push(...erros.map((erro) => `specs/${pasta}/spec.md, ${erro}`));
    const nosTestes = citados.get(numero) ?? new Set();
    const provado = (id) => (passaram ? (passaram.get(numero)?.has(id) ?? false) : nosTestes.has(id));
    const doPlano = join(pastaDasSpecs, pasta, "tasks.md");
    const tarefas = lerTarefas(existsSync(doPlano) ? readFileSync(doPlano, "utf8") : "");
    const construido = (caso) => {
      const passos = tarefas.get(codigoDe(caso));
      // Com tarefas, elas dizem em que ponto a fatia está. Sem os títulos das atividades, não dá para saber
      if (passos && (passos.has(SEM_TITULO) || !passos.has("12"))) return false;
      return ["12", "13"].every((atividade) => passos?.get(atividade)?.feitas === passos?.get(atividade)?.total);
    };
    const existentes = new Set(casos.flatMap((caso) => caso.criterios.map((c) => c.id)));
    for (const id of nosTestes) {
      if (!existentes.has(id)) avisos.push(`spec ${numero}: um teste cita [${id}], que não existe na spec`);
    }

    let daSpec = 0;
    let comTeste = 0;
    let faltam = 0;
    let especificados = 0;
    const emAndamento = [];
    for (const caso of casos) {
      const semTeste = caso.criterios.filter((c) => !provado(c.id));
      if (caso.situacao === "Implementada") {
        daSpec += caso.criterios.length;
        comTeste += caso.criterios.length - semTeste.length;
        for (const { id } of caso.criterios.filter((c) => provado(c.id) && !foraDaTela.has(`${numero} ${c.id}`))) {
          avisos.push(`spec ${numero}: só o teste da tela cita [${id}], e nele a API é de mentira. Se há regra no critério, falta o teste da fatia`);
        }
        for (const { id, linha } of semTeste) {
          const motivo = nosTestes.has(id) ? `o teste do critério [${id}] não rodou ou não passou` : `nenhum teste cita o critério [${id}]`;
          falhas.push(`spec ${numero}: ${motivo} (specs/${pasta}/spec.md, linha ${linha})`);
        }
      } else {
        especificados += caso.criterios.length;
        faltam += semTeste.length;
        // Só o caso de uso que já tem algum teste: os que ninguém começou encheriam a tela.
        if (semTeste.length > 0 && semTeste.length < caso.criterios.length) {
          emAndamento.push(`  ${codigoDe(caso)}: ainda sem teste ${semTeste.map(({ id }) => `[${id}]`).join(", ")}`);
        }
      }
      // O número no nome de um teste não prova a fatia inteira: o do domínio cita o critério antes de haver rota, banco ou tela
      if (caso.situacao === "Especificada" && caso.criterios.length > 0 && semTeste.length === 0 && construido(caso)) {
        avisos.push(`spec ${numero}: o ${codigoDe(caso)} está construído, com teste em todo critério. Falta a atividade 14, que o marca como Implementada`);
      }
    }
    total += daSpec;
    cobertos += comTeste;
    aFazer += especificados;
    aFazerComTeste += especificados - faltam;
    const implementados = casos.filter((caso) => caso.situacao === "Implementada").length;
    const partes = [`${implementados} de ${casos.length} ${casos.length === 1 ? "caso de uso implementado" : "casos de uso implementados"}`];
    if (implementados > 0) partes.push(`${comTeste} de ${daSpec} critérios com teste`);
    if (especificados > 0) partes.push(`${especificados - faltam} de ${especificados} critérios com teste nos que ainda estão como Especificada`);
    linhas.push(`spec ${numero}: ${partes.join("; ")}`, ...emAndamento);
  }
  for (const numero of citados.keys()) {
    if (!numeros.has(numero)) avisos.push(`os testes citam a spec ${numero}, que não existe em specs/`);
  }
  return { linhas, falhas, avisos, total, cobertos, aFazer, aFazerComTeste };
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

if (ehOComando(import.meta.filename)) {
  await comando(async () => {
    const { linhas, falhas, avisos } = conferirCriterios();
    for (const linha of linhas) console.log(linha);
    if (linhas.length === 0 && falhas.length === 0) console.log("Nenhuma spec em specs/ ainda (atividade 11).");
    for (const aviso of avisos) console.log(`aviso: ${aviso}`);
    for (const falha of falhas) console.error(`falta: ${falha}`);
    return falhas.length > 0 ? 1 : 0;
  });
}
