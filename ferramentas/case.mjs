// npm run case: confere o projeto do VargasCode IACASE que o agente de IA rascunhou em docs/case/, completa os ids, os códigos e o lugar das
// classes no desenho e diz o que mudou desde o último commit. Com a pasta aberta no IACASE, o rascunho aparece lá sozinho.
import { spawnSync } from "node:child_process";
import { statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { abrirProjeto, EXEMPLO, jsonsDoCase, lerTexto, PASTA_DO_CASE } from "./lib/case.mjs";
import { comando, ehOComando, ErroDeUso, RAIZ } from "./lib/projeto.mjs";
import { abrirEspacoNoDesenho, completarRascunho, guardarNumeros, oQueMudouNoRascunho, regrasAConfirmar } from "./lib/rascunho.mjs";

/** Um arquivo salvo mais de um minuto depois da data que está dentro dele foi mudado fora do IACASE. */
const UM_MINUTO = 60_000;

/**
 * Só grava quando nada novo está errado. O que já estava assim no último commit é da pessoa: vira aviso, para o agente não apagar nada.
 * @returns {{ arquivo: string, erros: string[], avisos: string[], mudou: boolean, completados: number, mudancas: ReturnType<typeof oQueMudouNoRascunho>, aConfirmar: object[] }}
 */
export function conferirRascunho(raiz = RAIZ, anterior = doUltimoCommit) {
  const arquivos = jsonsDoCase(raiz).filter((arquivo) => arquivo !== EXEMPLO);
  if (arquivos.length === 0) {
    throw new ErroDeUso(`Não há projeto seu em ${PASTA_DO_CASE}/. Crie-o no VargasCode IACASE, em Novo Projeto, clique em Abrir e escolha a pasta deste repositório.`);
  }
  if (arquivos.length > 1) throw new ErroDeUso(`Há mais de um projeto em ${PASTA_DO_CASE}/: ${arquivos.join(", ")}. Deixe um só.`);
  const [arquivo] = arquivos;
  const caminho = join(raiz, arquivo);
  const projeto = abrirProjeto(raiz, arquivo);
  const antes = anterior(raiz, arquivo);
  abrirEspacoNoDesenho(antes, projeto);
  guardarNumeros(antes, projeto);
  const { erros: todos, malFeitos, completados } = completarRascunho(projeto);
  const jaEstavam = antes?.requirementsDoc && todos.length > 0 ? completarRascunho(structuredClone(antes)).erros : [];
  const ehAviso = (erro) => jaEstavam.includes(erro) && !malFeitos.includes(erro);
  const [erros, avisos] = [todos.filter((erro) => !ehAviso(erro)), todos.filter(ehAviso)];
  if (erros.length > 0) return { arquivo, erros, avisos, mudou: false, completados: 0, mudancas: [], aConfirmar: [] };

  const semData = ({ updatedAt, ...resto }) => JSON.stringify(resto);
  const diferente = !antes || semData(antes) !== semData(projeto);
  const mudancas = oQueMudouNoRascunho(antes, projeto);
  const datado = Date.parse(projeto.updatedAt) || 0;
  const mudou = antes ? diferente && datado <= (Date.parse(antes.updatedAt) || 0) : statSync(caminho).mtimeMs - datado > UM_MINUTO;
  // Pela data, o IACASE avisa quando o arquivo importado é mais antigo do que o projeto aberto.
  if (completados > 0 || mudou) projeto.updatedAt = new Date().toISOString();
  const novo = JSON.stringify(projeto, null, 2);
  if (novo !== lerTexto(caminho).trimEnd()) writeFileSync(caminho, novo);
  return { arquivo, erros, avisos, mudou: diferente, completados, mudancas, aConfirmar: regrasAConfirmar(projeto) };
}

function doUltimoCommit(raiz, arquivo) {
  const { status, stdout } = spawnSync("git", ["show", `HEAD:./${arquivo}`], { cwd: raiz, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (status !== 0) return null;
  try {
    return JSON.parse(stdout.replace(/^\uFEFF/, ""));
  } catch {
    return null;
  }
}

if (ehOComando(import.meta.filename)) {
  await comando(async () => {
    const { arquivo, erros, avisos, mudou, completados, mudancas, aConfirmar } = conferirRascunho();
    for (const aviso of avisos) console.log(`aviso: ${aviso} Já estava assim no último commit: não apague nada por isso, diga à pessoa.`);
    if (erros.length > 0) {
      for (const erro of erros) console.error(`falta: ${erro}`);
      console.error(`\nNada foi gravado em ${arquivo}. Corrija e rode de novo.`);
      return 1;
    }
    console.log(`${arquivo}: confere${completados > 0 ? ", e o que era mecânico foi completado" : ""}.`);
    if (!mudou) console.log("Nada mudou desde o último commit.");
    else if (mudancas.length === 0) console.log("Desde o último commit, só mudaram o lugar das coisas no desenho ou os números internos.");
    else console.log("\nO que mudou desde o último commit (+ entrou, ~ mudou, - saiu):");
    for (const { parte, entrou, mudou, saiu } of mudancas) {
      for (const [sinal, nomes] of [["+", entrou], ["~", mudou], ["-", saiu]]) if (nomes.length > 0) console.log(`  ${parte.padEnd(17)} ${sinal} ${nomes.join(", ")}`);
    }
    if (aConfirmar.length > 0) {
      console.log("\nO agente supôs, e o cliente precisa confirmar:");
      for (const { id, statement } of aConfirmar) console.log(`  ${id}  ${statement}`);
    }
    if (mudancas.length > 0) console.log("\nAgente: a resposta termina com o que entrou, as três decisões mais discutíveis e o que você supôs (docs/agente/LEIA-ME.md).");
    if (mudou) console.log("\nAgora é com você: com a pasta deste repositório aberta no VargasCode IACASE, o rascunho já está na tela.\nAvalie cada item e corrija lá mesmo: o arquivo se salva sozinho.");
  });
}
