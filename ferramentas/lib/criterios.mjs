// Lê os critérios [n.n] das specs e os que os testes citam. Quem compara os dois é ferramentas/criterios.mjs.
import ts from "typescript";

const CASO_DE_USO = /^###\s+UC\s*0*(\d+)\s*[·—–:.-]*\s*(.*)$/i;
const SPEC_CITADA = /\bspec[\s-]*(\d{3})\b/i;
const SITUACAO = /^\*\*Situa[çc][ãa]o\*\*\s*:\s*(.*?)\s*$/i;
const CRITERIO = /^\s*[-*]\s+(?:\*\*)?\[(\d+)\.(\d+)\](?:\*\*)?/;
// Uma linha que começa com o número, mas de outro jeito: lista numerada, tabela, caixa de marcar. Ignorada, sumiria da conta.
const QUASE_CRITERIO = /^\s*(?:(?:[-*+]|\d+[.)]|\|)\s*)?(?:\[[ xX]\]\s*)?[*_`]*\[(\d+)\.(\d+)\]/;
const SITUACOES = ["Especificada", "Implementada"];

/**
 * Os casos de uso de uma spec, com a situação e os critérios. `erros` traz o que impede a conferência, com a linha.
 * @returns {{ casos: { numero: number, titulo: string, situacao: string | null, linha: number,
 *   criterios: { id: string, linha: number }[] }[], erros: string[] }}
 */
export function lerCriterios(textoDaSpec) {
  const casos = [];
  const erros = [];
  const vistos = new Map();
  let atual = null;
  let emCodigo = 0;

  textoDaSpec.split(/\r?\n/).forEach((texto, i) => {
    const linha = i + 1;
    if (/^\s*(```|~~~)/.test(texto)) emCodigo = emCodigo ? 0 : linha;
    if (emCodigo) return;

    const caso = CASO_DE_USO.exec(texto);
    if (caso) {
      atual = { numero: Number(caso[1]), titulo: caso[2].trim(), situacao: null, linha, criterios: [] };
      if (casos.some((c) => c.numero === atual.numero)) erros.push(`linha ${linha}: o ${codigoDe(atual)} aparece duas vezes`);
      casos.push(atual);
      return;
    }
    if (/^#{1,3}\s/.test(texto)) atual = null;

    const situacao = SITUACAO.exec(texto);
    if (situacao && atual) {
      if (SITUACOES.includes(situacao[1])) atual.situacao = situacao[1];
      else erros.push(`linha ${linha}: a situação é "${situacao[1]}"; escreva Especificada ou Implementada`);
      if (!SITUACOES.includes(situacao[1])) atual.situacao = "inválida";
      return;
    }

    const criterio = CRITERIO.exec(texto);
    if (!criterio) {
      const quase = atual && QUASE_CRITERIO.exec(texto);
      if (quase) erros.push(`linha ${linha}: escreva o critério como "- **[${quase[1]}.${quase[2]}]** **Dado** …"; assim ele não é contado`);
      return;
    }
    const id = `${criterio[1]}.${criterio[2]}`;
    if (!atual) {
      erros.push(`linha ${linha}: o critério [${id}] está fora de um caso de uso ("### UC${criterio[1].padStart(2, "0")} · …")`);
    } else if (Number(criterio[1]) !== atual.numero) {
      erros.push(`linha ${linha}: o critério [${id}] está no ${codigoDe(atual)}; o primeiro número é o do caso de uso`);
    } else if (vistos.has(id)) {
      erros.push(`linha ${linha}: o critério [${id}] já aparece na linha ${vistos.get(id)}`);
    } else {
      vistos.set(id, linha);
      atual.criterios.push({ id, linha });
    }
  });

  if (emCodigo) erros.push(`linha ${emCodigo}: o bloco de código aberto aqui não fecha, e o resto do arquivo não é lido`);
  if (casos.length === 0) erros.push('nenhum caso de uso encontrado; cada um começa com "### UC01 · …"');
  for (const caso of casos) {
    if (caso.situacao === null) {
      erros.push(`linha ${caso.linha}: falta a situação do ${codigoDe(caso)} ("**Situação**: Especificada")`);
    }
    if (caso.criterios.length === 0) erros.push(`linha ${caso.linha}: o ${codigoDe(caso)} não tem critério "- **[${caso.numero}.1]** …"`);
  }
  return { casos, erros };
}

/** UC03, como no VargasCode IACASE. */
export function codigoDe({ numero }) {
  return `UC${String(numero).padStart(2, "0")}`;
}

/**
 * Os critérios que os testes de um arquivo citam, por spec. O `describe` diz a spec (`spec 001`), e o nome do teste, o
 * critério: `[1.1]` ou o intervalo `[1.1]-[1.4]`. Teste pulado, marcado como pendente ou comentado não conta.
 * @returns {{ porSpec: Map<string, Set<string>>, avisos: string[] }}
 */
export function criteriosNosTestes(codigo, arquivo = "teste.ts") {
  const fonte = ts.createSourceFile(arquivo, codigo, ts.ScriptTarget.Latest, true, arquivo.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const porSpec = new Map();
  const avisos = [];

  const visitar = (no, spec) => {
    const chamada = ts.isCallExpression(no) ? chamadaDeTeste(no) : null;
    if (chamada?.pulado) return;
    if (!chamada) return ts.forEachChild(no, (filho) => visitar(filho, spec));

    const citada = SPEC_CITADA.exec(chamada.nome)?.[1] ?? spec;
    if (chamada.tipo === "test") {
      const ids = expandir(chamada.nome);
      if (ids.length > 0 && !citada) {
        const { line } = fonte.getLineAndCharacterOfPosition(no.getStart());
        avisos.push(`${arquivo}:${line + 1}: o teste cita [${ids[0]}], mas nenhum describe diz a spec ("spec 001 · …")`);
      } else if (ids.length > 0) {
        if (!porSpec.has(citada)) porSpec.set(citada, new Set());
        for (const id of ids) porSpec.get(citada).add(id);
      }
    }
    for (const argumento of no.arguments) ts.forEachChild(argumento, (filho) => visitar(filho, citada));
  };
  visitar(fonte, null);
  return { porSpec, avisos };
}

/**
 * Os critérios dos testes que passaram, no relatório JSON do Vitest. É a prova que o nome do teste, sozinho, não dá: ele
 * pode ter sido pulado por um `skipIf` ou ficado de fora por causa de um `.only`.
 * @returns {Map<string, Set<string>>}
 */
export function criteriosQuePassaram(relatorio) {
  const porSpec = new Map();
  for (const { assertionResults } of relatorio.testResults) {
    for (const { status, title, ancestorTitles } of assertionResults) {
      const spec = [title, ...[...ancestorTitles].reverse()].map((nome) => SPEC_CITADA.exec(nome)?.[1]).find(Boolean);
      if (status !== "passed" || !spec) continue;
      if (!porSpec.has(spec)) porSpec.set(spec, new Set());
      for (const id of expandir(title)) porSpec.get(spec).add(id);
    }
  }
  return porSpec;
}

/** Reconhece `test("…")`, `it.each([…])("…")`, `describe.skip("…")` e parentes. */
function chamadaDeTeste(no) {
  const partes = [];
  let alvo = no.expression;
  while (!ts.isIdentifier(alvo)) {
    if (ts.isPropertyAccessExpression(alvo)) {
      partes.push(alvo.name.text);
      alvo = alvo.expression;
    } else if (ts.isCallExpression(alvo)) {
      alvo = alvo.expression;
    } else if (ts.isTaggedTemplateExpression(alvo)) {
      alvo = alvo.tag;
    } else {
      return null;
    }
  }
  const tipo = { describe: "describe", suite: "describe", test: "test", it: "test" }[alvo.text];
  const nome = no.arguments[0] && textoDe(no.arguments[0]);
  if (!tipo || nome === null || nome === undefined) return null;
  const naoRoda = ["skip", "todo", "fails"];
  const opcoes = no.arguments.filter(ts.isObjectLiteralExpression).flatMap((o) => [...o.properties]);
  const pulado =
    partes.some((parte) => naoRoda.includes(parte)) ||
    opcoes.some((p) => p.name && naoRoda.includes(p.name.getText()) && p.initializer?.kind !== ts.SyntaxKind.FalseKeyword);
  return { tipo, nome, pulado };
}

function textoDe(no) {
  if (ts.isStringLiteralLike(no)) return no.text;
  if (ts.isTemplateExpression(no)) return no.head.text + no.templateSpans.map((s) => s.literal.text).join(" ");
  if (ts.isBinaryExpression(no)) return `${textoDe(no.left) ?? ""}${textoDe(no.right) ?? ""}`;
  return null;
}

function expandir(nome) {
  const ids = new Set();
  for (const [, h1, c1, h2, c2] of nome.matchAll(/\[(\d+)\.(\d+)\](?:\s*(?:-|–|—|\ba\b)\s*\[(\d+)\.(\d+)\])?/g)) {
    ids.add(`${h1}.${c1}`);
    if (h2 === undefined) continue;
    ids.add(`${h2}.${c2}`);
    // O intervalo só faz sentido dentro de um caso de uso: [1.2]-[1.5].
    if (h1 === h2) for (let c = Number(c1); c < Number(c2); c++) ids.add(`${h1}.${c}`);
  }
  return [...ids];
}
