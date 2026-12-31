// npm run atividade: em que ponto está cada uma das 15 atividades e qual é a próxima frase para o agente de IA.
// npm run atividade -- 07 (ou -- 11 UC01): dá para começar esta? O que falta das anteriores, em que ponto ela está e que arquivos o agente lê.
// Com o número, quem pergunta vai ler os documentos: antes de responder, atualiza os que saem do VargasCode IACASE, como o npm run specs.
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { ATIVIDADES, atividadeDaFatia, lerAtividades, NAO_SEPARADAS, prepararAtividade } from "./lib/atividades.mjs";
import { EXEMPLO, jsonsDoCase } from "./lib/case.mjs";
import { codigoDe } from "./lib/criterios.mjs";
import { comando, ehOComando, ErroDeUso, RAIZ } from "./lib/projeto.mjs";
import { gerarSpecs } from "./lib/specs.mjs";

const SINAL = { pronta: "[x]", incompleta: "[~]", vazia: "[ ]" };

if (ehOComando(import.meta.filename)) {
  await comando((args) => {
    const { numero, caso } = lerPedido(args);
    const aviso = numero ? atualizarDocumentos() : null;
    const lidas = lerAtividades(RAIZ);
    console.log(numero ? escreverUma(lidas, prepararAtividade(lidas, numero, caso)) : escreverTodas(lidas));
    const arquivo = numero ? arquivoDoCase() : null;
    if (arquivo) console.log(arquivo);
    if (aviso) console.log(`\naviso: ${aviso}`);
    return 0;
  });
}

/** `7`, `07`, `11 UC01`, `11 uc1`: do jeito que vier. */
export function lerPedido(args) {
  const texto = args.join(" ").trim();
  if (texto === "") return { numero: null, caso: null };
  const [, digitos, resto] = /^(\d{1,2})\b(.*)$/.exec(texto) ?? [];
  const caso = /\bUC\s*0*(\d+)\b/i.exec(resto ?? "")?.[1];
  if (!digitos || (resto.trim() !== "" && !caso)) throw new ErroDeUso("Use: npm run atividade, npm run atividade -- 07 ou npm run atividade -- 11 UC01");
  return { numero: digitos.padStart(2, "0"), caso: caso ? codigoDe({ numero: Number(caso) }) : null };
}

/** Os documentos em texto têm de dizer o mesmo que o IACASE antes de alguém os ler. Sem projeto do aluno, não há o que atualizar. */
function atualizarDocumentos() {
  if (!jsonsDoCase(RAIZ).some((arquivo) => arquivo !== EXEMPLO)) return null;
  try {
    const { escritas, documentos, avisos } = gerarSpecs();
    const escritos = [...documentos, ...escritas];
    if (escritos.length > 0) console.log(`Atualizado a partir do IACASE: ${escritos.join(", ")}\n`);
    return avisos.length > 0 ? `${avisos.length === 1 ? "um aviso" : `${avisos.length} avisos`} do IACASE. Veja com npm run specs.` : null;
  } catch (error) {
    if (!(error instanceof ErroDeUso)) throw error;
    return `os documentos ficaram como estavam. ${error.message}`;
  }
}

/** Que arquivo foi lido e quando mudou: é o que diz se a pessoa está com a pasta deste repositório aberta no IACASE. */
export function arquivoDoCase(raiz = RAIZ, agora = Date.now()) {
  const arquivo = jsonsDoCase(raiz).find((nome) => nome !== EXEMPLO);
  if (!arquivo) return null;
  const minutos = Math.floor((agora - statSync(join(raiz, arquivo)).mtimeMs) / 60_000);
  const [quantos, unidade] = minutos < 60 ? [minutos, "minuto"] : minutos < 1440 ? [Math.floor(minutos / 60), "hora"] : [Math.floor(minutos / 1440), "dia"];
  return `Arquivo do IACASE: ${arquivo}, mudado ${quantos < 1 ? "agora há pouco" : `há ${quantos} ${unidade}${quantos === 1 ? "" : "s"}`}`;
}

export function escreverTodas({ projeto, situacoes, fatias, agora, foraDaMain }) {
  const linhas = [projeto ? `As atividades de ${projeto}   [x] pronta   [~] incompleta   [ ] por fazer\n` : "Ainda não há projeto seu em docs/case/. Crie-o no VargasCode IACASE: Novo Projeto e, depois, Abrir › Escolher a pasta.\n"];
  for (const { numero, nome, porCaso } of ATIVIDADES) {
    if (porCaso) continue;
    if (numero === "15") linhas.push(...(fatias.length > 0 ? escreverFatias(fatias) : [`${SINAL.vazia} 11 a 14  Especificar, implementar, fazer a tela e verificar   uma vez para cada caso de uso da 07`]));
    const { estado, feito, falta } = situacoes.get(numero);
    const resumo = estado === "incompleta" ? `falta: ${falta.map((texto) => texto.split(":")[0]).join("; ")}` : estado === "pronta" ? feito : "";
    linhas.push(`${SINAL[estado]} ${numero}  ${nome.padEnd(56)} ${resumo}`.trimEnd());
  }
  linhas.push("");
  if (foraDaMain) linhas.push(`Antes: a fatia do ${foraDaMain.codigo} está pronta, na branch ${foraDaMain.branch}. Peça a um colega que leia o pull request, junte à main e volte a ela.`);
  linhas.push(agora ? `Agora: atividade ${agora.atividade}, de quem é: ${agora.quem}.\nNo chat do agente: ${agora.frase}` : "Tudo pronto.");
  return linhas.join("\n");
}

function escreverFatias(fatias) {
  const passo = (fatia, numero) => {
    if (fatia.implementada) return "[x]";
    if (numero === "11") return fatia.especificada ? "[x]" : "[ ]";
    const { feitas, total } = fatia.passos[numero];
    if (numero === "14" || total === 0) return "[ ]";
    return feitas === total ? "[x]" : `${feitas}/${total}`;
  };
  // As que ninguém começou são muitas no começo: bastam as próximas, na ordem do cronograma.
  const comecadas = fatias.filter((f) => f.implementada || f.especificada);
  const porComecar = fatias.filter((f) => !comecadas.includes(f) && !f.adiada);
  const mostrar = [...comecadas, ...porComecar.slice(0, 5)];
  const linhas = ["", `    ${"Cada caso de uso".padEnd(46)} 11     12     13     14`];
  for (const fatia of mostrar) linhas.push(`    ${`${fatia.codigo} ${fatia.nome}`.slice(0, 45).padEnd(46)} ${["11", "12", "13", "14"].map((n) => passo(fatia, n).padEnd(6)).join(" ")}`.trimEnd());
  if (porComecar.length > 5) linhas.push(`    e mais ${porComecar.length - 5} por começar`);
  const adiadas = fatias.filter((f) => f.adiada && !f.especificada).map(({ codigo }) => codigo);
  if (adiadas.length > 0) linhas.push(`    para depois: ${adiadas.join(", ")}`);
  return [...linhas, ""];
}

export function escreverUma({ situacoes }, { atividade, fatia, pare, incompletas }, raiz = RAIZ) {
  const linhas = [`Atividade ${atividade.numero} · ${atividade.nome}${fatia ? `: ${fatia.codigo} ${fatia.nome}, do contexto ${fatia.contexto}` : ""}`, `De quem é a primeira versão: ${atividade.quem}`];
  for (const motivo of pare) linhas.push(`Pare: ${motivo}.`);
  for (const motivo of incompletas) linhas.push(`Incompleta: ${motivo}.`);
  if (pare.length === 0) {
    if (fatia) linhas.push(...ondeEstaAFatia(atividade.numero, fatia));
    else {
      const { estado, feito, falta, confira } = situacoes.get(atividade.numero);
      linhas.push(estado === "vazia" ? "Situação: por começar" : `Situação: ${[feito, estado === "pronta" && "nada falta"].filter(Boolean).join(", ")}`);
      linhas.push(...falta.map((texto) => `  falta ${texto}`), ...confira.map((texto) => `  confira ${texto}`));
    }
    const ler = [...(fatia ? arquivosDaFatia(atividade.numero, fatia, raiz) : []), ...atividade.ler];
    if (ler.length > 0) linhas.push(`Leia: ${ler.join(", ")}`);
  }
  linhas.push(`Roteiro: docs/agente/${atividade.roteiro} (as regras de todas estão em docs/agente/LEIA-ME.md)`);
  return linhas.join("\n");
}

function ondeEstaAFatia(numero, fatia) {
  const linhas = [`Branch: ${fatia.codigo.toLowerCase()}-${fatia.fatia}   Fatia: ${fatia.modulo}/${fatia.fatia}   Nos testes: spec ${fatia.spec}`];
  if (numero === "11") linhas.push(`Situação: ${fatia.especificada ? "já tem plano e tarefas" : fatia.semTitulo ? `as tarefas ${NAO_SEPARADAS}` : "por começar"}`);
  else {
    const { feitas, total, proxima } = fatia.passos[numero];
    linhas.push(`Situação: ${feitas} de ${total} ${total === 1 ? "tarefa feita" : "tarefas feitas"}${proxima ? `; a próxima é a ${proxima}` : ""}`);
  }
  if (fatia.implementada) linhas.push("O caso de uso já está como Implementada.");
  else if (atividadeDaFatia(fatia) !== numero) linhas.push(`O ${fatia.codigo} está na atividade ${atividadeDaFatia(fatia)}.`);
  return linhas;
}

function arquivosDaFatia(numero, { pasta, modulo }, raiz) {
  const daSpec = ["spec.md", ...(numero === "11" ? [] : ["plan.md", "tasks.md"])].map((nome) => `${pasta}/${nome}`);
  const migrations = existsSync(join(raiz, "contracts/db/migrations")) ? readdirSync(join(raiz, "contracts/db/migrations")).filter((nome) => nome.endsWith(`_${modulo.replaceAll("-", "_")}.sql`)) : [];
  const contrato = [`contracts/openapi/paths/${modulo}.yaml`, ...migrations.map((nome) => `contracts/db/migrations/${nome}`)].filter((caminho) => existsSync(join(raiz, caminho)));
  return [...daSpec, ...(numero === "14" ? [] : contrato)];
}
