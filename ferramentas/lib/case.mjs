// O projeto do VargasCode IACASE (docs/case/*.json): onde ele fica, como se lê e o que as specs e os documentos tiram dele do mesmo
// jeito, como as regras de negócio e os requisitos não funcionais.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ErroDeUso } from "./projeto.mjs";

export const PASTA_DO_CASE = "docs/case";
export const EXEMPLO = `${PASTA_DO_CASE}/exemplo-acervo.json`;
/** Só o exemplo tem estes dois. Um basta: quem apaga o JSON à mão deixa o módulo e a migration. */
const SINAIS_DO_EXEMPLO = [EXEMPLO, "specs/001-exemplo-acervo"];
export const temExemplo = (raiz) => SINAIS_DO_EXEMPLO.some((caminho) => existsSync(join(raiz, caminho)));
/** O começo de todo arquivo gerado. Sem ela, o arquivo é de quem o escreveu, e nenhum comando passa por cima. */
export const MARCA = "<!-- Gerado pelo comando npm run specs";
export const MODULOS = "packages/modules";

export function jsonsDoCase(raiz) {
  const pasta = join(raiz, PASTA_DO_CASE);
  return existsSync(pasta) ? readdirSync(pasta).filter((nome) => nome.toLowerCase().endsWith(".json")).sort().map((nome) => `${PASTA_DO_CASE}/${nome}`) : [];
}

export function abrirProjeto(raiz, arquivo) {
  let projeto;
  try {
    projeto = JSON.parse(lerTexto(join(raiz, arquivo)));
  } catch {
    throw new ErroDeUso(`Não consegui ler ${arquivo}: o arquivo não é um JSON válido. Rode npm run case para saber onde está o erro ou volte à versão do último commit. Nada foi alterado.`);
  }
  if (!Array.isArray(projeto?.useCases) || !projeto.requirementsDoc) {
    throw new ErroDeUso(`${arquivo} não é um projeto do VargasCode IACASE. Abra a pasta deste repositório no IACASE, e ele salva o projeto aqui. Nada foi alterado.`);
  }
  return projeto;
}

export const requisitosDe = (projeto) => (projeto.requirementsDoc.functionalCategories ?? []).flatMap((c) => c.requirements ?? []);

/** "RN-01, 02 e 03" são três regras. Já em "RN-05, 14 dias" e "RN-02 (3 exemplares)" o segundo número não é regra, nem "RNF-05". */
export function regrasCitadas(texto) {
  const ids = new Set();
  let depoisDeRegra = true;
  for (const parte of semPonto(texto).split(/\s*[,;/]\s*|\s+e\s+/i)) {
    const comSigla = [...parte.matchAll(/\bRN\s*[-–—]?\s*(\d+)/gi)].map(([, numero]) => numero);
    const citadas = comSigla.length === 0 && depoisDeRegra && /^\d+$/.test(parte) ? [parte] : comSigla;
    for (const numero of citadas) ids.add(idDaRegra(numero));
    depoisDeRegra = citadas.length > 0;
  }
  return [...ids];
}

/** A lista Regras de Negócio do IACASE. Num projeto de antes dela, os enunciados "RN-01 — …" digitados nos requisitos. */
export function regrasDoDocumento(projeto) {
  const regras = new Map();
  for (const { id, statement, type, source } of projeto.requirementsDoc.businessRules ?? []) {
    if (/\d/.test(id) && limpo(statement)) regras.set(idDaRegra(id), { enunciado: limpo(statement), tipo: limpo(type).toLowerCase(), origem: limpo(source) });
  }
  const textos = [...requisitosDe(projeto).map((r) => r.nonFunctionalNotes), ...(projeto.domainConcepts ?? []).map((c) => c.notes)];
  for (const linha of textos.flatMap((texto) => String(texto ?? "").split(/\r?\n/))) {
    const [, id, enunciado] = /^[\s•*·-]*(RN\s*[-–—]?\s*\d+)\s*[—–:.-]\s*(\S.*)$/i.exec(linha) ?? [];
    if (id && !regras.has(idDaRegra(id))) regras.set(idDaRegra(id), { enunciado: limpo(enunciado), tipo: "", origem: "" });
  }
  return regras;
}

/** Os requisitos não funcionais, com os requisitos em que cada um pesa ou a marca de que vale para o sistema todo. */
export function naoFuncionaisDoDocumento(projeto) {
  const requisitos = requisitosDe(projeto);
  return (projeto.requirementsDoc.supplementaryRequirements ?? [])
    .map((rnf) => ({
      id: limpo(rnf.id),
      categoria: limpo(rnf.category).toLowerCase(),
      nome: semPonto(rnf.name),
      texto: semPonto(rnf.description) || semPonto(rnf.name),
      medida: semPonto(rnf.measure),
      paraTodos: rnf.appliesToAll === true,
      requisitos: requisitos.filter((r) => r.supplementaryIds?.includes(rnf.id)).map((r) => r.id),
    }))
    .filter(({ texto }) => texto);
}

/** A primeira linha em que o arquivo não é o que o comando escreveria, contada a partir de 1. Espaço no fim da linha não conta. */
export function linhaQueDifere(certo, atual) {
  const [a, b] = [linhasDe(certo), linhasDe(atual)];
  const onde = Array.from({ length: Math.max(a.length, b.length) }, (_, i) => i).find((i) => a[i] !== b[i]);
  return onde === undefined ? null : onde + 1;
}

export const limpo = (texto) => String(texto ?? "").replace(/\s+/g, " ").trim();
export const semPonto = (texto) => limpo(texto).replace(/[\s.,;:]+$/, "");
/** O Bloco de Notas e o PowerShell podem pôr uma marca invisível (BOM) no começo do arquivo. */
export const lerTexto = (caminho) => readFileSync(caminho, "utf8").replace(/^\uFEFF/, "");
export const semCr = (texto) => texto.replaceAll("\r\n", "\n");
export const lista = (ids) => (ids.length > 1 ? `${ids.slice(0, -1).join(", ")} e ${ids.at(-1)}` : ids[0]);
const linhasDe = (texto) => texto.split("\n").map((linha) => linha.trimEnd());
const idDaRegra = (texto) => `RN-${/\d+/.exec(texto)[0].padStart(2, "0")}`;
