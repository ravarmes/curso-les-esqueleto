// Do mesmo projeto do VargasCode IACASE de onde saem as specs, os documentos que as pessoas e o agente leem antes do código:
// docs/requisitos/descricao.md, docs/requisitos/requisitos.md, docs/dominio.md, docs/analise/classes.md e três trechos do AGENTS.md.
// Só sai o que está no IACASE. O que ainda falta lá vira uma linha que diz a atividade em que se escreve.
import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  abrirProjeto, EXEMPLO, lerTexto, limpo, linhaQueDifere, lista, MARCA, naoFuncionaisDoDocumento, PASTA_DO_CASE, regrasCitadas,
  regrasDoDocumento, requisitosDe, semCr,
} from "./case.mjs";
import { quebraDe, trocarTrecho } from "./marcadores.mjs";
import { emKebab, validarNome } from "./nomes.mjs";

const AGENTES = "AGENTS.md";
/** Cada documento, com a parte do IACASE em que se escreve o que ele diz e a atividade dela. */
const DOCUMENTOS = {
  "docs/requisitos/descricao.md": { titulo: "Descrição do sistema", noCase: "a Descrição do Sistema", atividade: "01", escrever: escreverDescricao },
  "docs/requisitos/requisitos.md": { titulo: "Requisitos", noCase: "o Documento de Requisitos", atividade: "03", escrever: escreverRequisitos },
  "docs/dominio.md": { titulo: "Modelo de domínio", noCase: "o Modelo de Domínio", atividade: "05", escrever: escreverDominio },
  "docs/analise/classes.md": { titulo: "Classes", noCase: "o Diagrama de Classes", atividade: "08", escrever: escreverClasses },
};
const TRECHOS = {
  visao: { nome: "a visão do sistema", escrever: escreverVisao },
  modulos: { nome: "os módulos", escrever: escreverModulos },
  glossario: { nome: "o glossário", escrever: escreverGlossario },
};

/**
 * O que cada documento diz e o que deveria dizer. Não grava nada. O projeto de exemplo só vale enquanto não há o do aluno; sem nenhum
 * dos dois, os documentos dizem o que falta fazer.
 * @param {Map<string, string>} modulos o módulo de cada contexto que tem spec, pelo nome dele em kebab-case
 * @returns {{ arquivo: string | null, itens: { caminho: string, atual: string | null, novo: string }[], avisos: string[], falhas: string[] }}
 */
export function planejarDocumentos(raiz, arquivos, modulos) {
  const doAluno = arquivos.filter((arquivo) => arquivo !== EXEMPLO);
  if (doAluno.length > 1) {
    const aviso =
      `há mais de um projeto em ${PASTA_DO_CASE}/: ${lista(doAluno)}. Os documentos saem de um só, e por isso ${lista([...Object.keys(DOCUMENTOS), AGENTES])} ` +
      "ficaram como estavam. Deixe lá só o do seu projeto e rode npm run specs.";
    return { arquivo: null, itens: [], avisos: [aviso], falhas: [aviso] };
  }
  const arquivo = doAluno[0] ?? arquivos[0] ?? null;
  const modelo = lerModelo(arquivo ? abrirProjeto(raiz, arquivo) : { useCases: [], requirementsDoc: {} }, modulos);
  const [itens, avisos, falhas] = [[], [], []];
  for (const { nome, modulo } of modelo.contextos) {
    const { ok, motivo } = validarNome(modulo);
    if (!ok) avisos.push(`o contexto ${nome} não pode virar módulo: ${motivo}. Mude o nome dele no Modelo de Domínio, no VargasCode IACASE.`);
  }

  for (const [caminho, { titulo, noCase, atividade, escrever }] of Object.entries(DOCUMENTOS)) {
    const atual = existsSync(join(raiz, caminho)) ? lerTexto(join(raiz, caminho)) : null;
    if (atual !== null && !atual.includes(MARCA)) {
      avisos.push(`${caminho} não foi gerado do IACASE, e o npm run specs não apaga o que você escreveu. Leve o que está nele para ${noCase}, no VargasCode IACASE, apague o arquivo e rode o comando de novo.`);
      continue;
    }
    const corpo = arquivo
      ? escrever(modelo)
      : `Ainda não há projeto do VargasCode IACASE em \`${PASTA_DO_CASE}/\`. No IACASE, abra a pasta deste repositório, escreva ${noCase} (atividade ${atividade}) e rode \`npm run specs\`.`;
    const novo = `# ${titulo}${modelo.nome && `: ${modelo.nome}`}\n\n${MARCA}${aPartirDe(arquivo)}.\n     Não edite: mude no VargasCode IACASE e rode o comando de novo. -->\n\n${corpo}\n`;
    itens.push({ caminho, atual, novo: atual === null ? novo : novo.replaceAll("\n", quebraDe(atual)) });
  }

  if (existsSync(join(raiz, AGENTES))) {
    const atual = lerTexto(join(raiz, AGENTES));
    let novo = atual;
    const semLugar = [];
    for (const [chave, { nome, escrever }] of Object.entries(TRECHOS)) {
      const abre = `<!-- [specs:${chave}:inicio] Gerado pelo comando npm run specs${aPartirDe(arquivo)}. Não edite até a marca do fim: mude no VargasCode IACASE. -->`;
      const trocado = trocarTrecho(novo, `specs:${chave}`, `${abre}\n\n${escrever(modelo)}\n\n`);
      if (trocado === null) semLugar.push([chave, nome]);
      else novo = trocado;
    }
    if (semLugar.length > 0) {
      const aviso =
        `no ${AGENTES} faltam as marcas de onde entram ${lista(semLugar.map(([, nome]) => nome))}, e o npm run specs não apaga o que você escreveu. ` +
        `Para ele preencher cada trecho, troque o que está lá por estas duas linhas:\n${semLugar.map(([chave]) => `  <!-- [specs:${chave}:inicio] -->\n  <!-- [specs:${chave}:fim] -->`).join("\n")}`;
      avisos.push(aviso);
      // Sem nenhuma das duas marcas, o trecho é de quem o escreveu. Com uma só, alguém apagou a outra sem querer.
      if (semLugar.some(([chave]) => atual.includes(`[specs:${chave}:`))) falhas.push(aviso);
    }
    itens.push({ caminho: AGENTES, atual, novo });
  }
  return { arquivo, itens, avisos, falhas };
}

/** Os documentos que precisam mudar entram nas mudanças do comando, para sair tudo junto ou nada. */
export function escreverDocumentos(mudancas, { itens }) {
  for (const { caminho, atual, novo } of itens) {
    if (atual === null) mudancas.criar(caminho, novo);
    else if (semCr(atual) !== semCr(novo)) mudancas.editar(caminho, () => novo);
  }
}

/** O que impede os documentos de dizer o mesmo que o IACASE. */
export function falhasDosDocumentos({ arquivo, itens, falhas }) {
  return falhas.concat(
    itens.flatMap(({ caminho, atual, novo }) => {
      if (atual === null) return arquivo ? [`${caminho} ainda não foi gerado. Rode npm run specs.`] : [];
      const linha = linhaQueDifere(novo, atual);
      if (linha === null) return [];
      if (!arquivo) return [`${caminho}, linha ${linha}: saiu de um projeto do IACASE que não está mais em ${PASTA_DO_CASE}/. Abra a pasta deste repositório no IACASE, salve o projeto nela e rode npm run specs.`];
      const oQue = caminho === AGENTES ? "O trecho entre as marcas [specs:…]" : "O arquivo";
      return [`${caminho}, linha ${linha}: não é o que está em ${arquivo}. ${oQue} não se edita: mude no VargasCode IACASE e rode npm run specs.`];
    }),
  );
}

/** O aviso do npm run verificar enquanto o AGENTS.md não descreve o sistema do aluno. */
export function oQueFaltaNoAgentsMd(raiz) {
  if (!existsSync(join(raiz, AGENTES))) return null;
  const texto = lerTexto(join(raiz, AGENTES));
  const comoPreencher = `no VargasCode IACASE e rode npm run specs.`;
  if (texto.includes(`npm run specs${aPartirDe(EXEMPLO)}`)) {
    return `Aviso: no ${AGENTES}, a visão, os módulos e o glossário ainda são os do exemplo. Escreva os do seu sistema ${comoPreencher}`;
  }
  const marcas = texto.split("[completar").length - 1;
  if (marcas === 0) return null;
  return `Aviso: o ${AGENTES} ainda tem ${marcas} ${marcas === 1 ? "parte" : "partes"} por completar (procure por "[completar"). Complete ${comoPreencher}`;
}

const aPartirDe = (arquivo) => (arquivo ? `, a partir de ${arquivo}` : "");

// ---- O projeto, com cada coisa no contexto dela ----

function lerModelo(projeto, modulos) {
  const dominio = projeto.domainModel ?? {};
  const modelo = {
    nome: frase(projeto.name),
    descricao: projeto.systemDescription ?? {},
    documento: projeto.requirementsDoc,
    // Como no IACASE: vale o cadastro do projeto, e o texto do documento só num projeto antigo, de quando ele se escrevia ali.
    cliente: limpo(projeto.client) || projeto.requirementsDoc.clientDescription,
    usuarios: (projeto.team ?? []).map(limpo).filter(Boolean).join(", ") || projeto.requirementsDoc.userDescription,
    conceitos: projeto.domainConcepts ?? [],
    subdominios: dominio.subdomains ?? [],
    externos: dominio.externalSystems ?? [],
    termos: (dominio.glossary ?? []).filter((termo) => limpo(termo.term)),
    maquinas: dominio.stateMachines ?? [],
    classes: (projeto.classDiagram?.nodes ?? []).filter((no) => no.type === "uml_class"),
    ligacoesDasClasses: projeto.classDiagram?.edges ?? [],
    /** O projeto de antes do modelo conceitual ter um desenho só dele o guardava no lugar do diagrama de classes. */
    conceitual: projeto.classDiagram?.isConceptual === true,
    classesDoConceitual: (projeto.conceptualModel?.nodes ?? []).filter((no) => no.type === "uml_class"),
    ligacoesDosConceitos: projeto.conceptualModel?.edges ?? [],
    regras: regrasDoDocumento(projeto),
    naoFuncionais: naoFuncionaisDoDocumento(projeto),
  };
  // Os do Modelo de Domínio primeiro. Um projeto antigo não tem essa parte: valem os que os conceitos, os casos de uso e as classes citam.
  const contextos = new Map();
  const contextoDe = (nome, doModelo = {}) => {
    const slug = emKebab(limpo(nome));
    if (!slug) return null;
    if (!contextos.has(slug)) contextos.set(slug, { ...doModelo, nome: limpo(nome), slug, modulo: modulos.get(slug) ?? slug, regras: new Set() });
    return contextos.get(slug);
  };
  for (const contexto of dominio.contexts ?? []) contextoDe(contexto.name, contexto);
  for (const { context } of [...modelo.conceitos, ...projeto.useCases, ...modelo.classes, ...modelo.termos, ...modelo.maquinas]) contextoDe(context);

  const requisitos = requisitosDe(projeto);
  const juntarRegras = (contexto, ids) => ids.filter((id) => modelo.regras.has(id)).forEach((id) => contexto?.regras.add(id));
  for (const conceito of modelo.conceitos) {
    for (const r of requisitos) if (limpo(r.subConcept) === limpo(conceito.name)) juntarRegras(contextoDe(conceito.context), regrasDoRequisito(r));
  }
  for (const caso of projeto.useCases) {
    juntarRegras(contextoDe(caso.context), (caso.acceptanceCriteria ?? []).flatMap((c) => regrasCitadas(c.rules)));
    for (const r of requisitos) if (caso.linkedRequirementIds?.includes(r.id)) juntarRegras(contextoDe(caso.context), regrasDoRequisito(r));
  }
  // Só o relatório diz o contexto dele: os outros requisitos têm o do conceito.
  for (const r of requisitos) juntarRegras(contextoDe(r.context), regrasDoRequisito(r));
  for (const maquina of modelo.maquinas) juntarRegras(contextoDe(maquina.context), (maquina.transitions ?? []).flatMap((t) => regrasCitadas(t.rules)));

  modelo.contextos = [...contextos.values()];
  modelo.contextoDe = (nome) => contextos.get(emKebab(limpo(nome))) ?? null;
  // Uma ligação cujo contexto ou sistema foi apagado não tem o que mostrar.
  const lados = new Map([...modelo.contextos.filter(({ id }) => id), ...modelo.externos.map((externo) => ({ ...externo, externo: true, nome: limpo(externo.name) }))].map((lado) => [lado.id, lado]));
  modelo.relacoes = (dominio.relations ?? [])
    .map((relacao) => ({ ...relacao, de: lados.get(relacao.supplierId), para: lados.get(relacao.consumerId) }))
    .filter(({ de, para }) => de && para);
  return modelo;
}

function regrasDoRequisito({ businessRuleIds, nonFunctionalNotes }) {
  const notas = String(nonFunctionalNotes ?? "").split(/\r?\n/);
  return [...new Set([...regrasCitadas((businessRuleIds ?? []).join(", ")), ...notas.flatMap(regrasCitadas)])].sort();
}

/** O que o contexto possui, como está no Modelo de Domínio. Num projeto sem essa parte, os conceitos que dizem ser dele. */
function oQuePossui(contexto, { conceitos, contextoDe }) {
  return celula(contexto.owns) || conceitos.filter((c) => contextoDe(c.context) === contexto).map((c) => celula(c.name)).join(", ");
}

// ---- docs/requisitos/descricao.md ----

function escreverDescricao({ descricao, documento }) {
  const perguntas = (descricao.questions ?? []).filter(({ question }) => limpo(question));
  return blocos(
    "## 1. Para que serve",
    paragrafos(documento.generalVision) || falta("a frase que diz para que o sistema serve", "01"),
    "## 2. O que o cliente contou",
    paragrafos(descricao.text) || falta("a descrição do sistema", "01"),
    "## 3. Perguntas ao cliente",
    perguntas.length > 0
      ? tabela(["Pergunta", "Resposta", "Quem respondeu"], perguntas.map((p) => [celula(p.question), celula(p.answer) || "ainda sem resposta", celula(p.answeredBy)]))
      : "Nenhuma até agora. O que ninguém souber responder entra aqui, pelo VargasCode IACASE.",
  );
}

// ---- docs/requisitos/requisitos.md ----

const TIPOS_DE_CAMPO = {
  text: "texto", number: "número", date: "data", datetime: "data e hora", select: "lista, uma opção", "select-filter": "lista com busca, uma opção",
  "multi-select": "lista, várias opções", "multi-select-detail": "lista, várias opções com um texto em cada", boolean: "sim ou não",
  textarea: "texto longo", email: "e-mail", image: "imagem",
};
const USO_NO_RELATORIO = { filter: "filtro", column: "coluna", totalization: "total" };

function escreverRequisitos({ documento, cliente, usuarios, conceitos, regras, naoFuncionais }) {
  const visao = [
    paragrafos(documento.generalVision),
    limpo(cliente) && `**Cliente**: ${frase(cliente)}`,
    limpo(usuarios) && `**Quem usa**: ${frase(usuarios)}`,
  ].filter(Boolean);
  const categorias = (documento.functionalCategories ?? []).filter((c) => c.requirements?.length > 0 || Object.keys(c.conceptFields ?? {}).length > 0);
  const comRequisito = new Set(categorias.flatMap((c) => gruposDe(c).map(({ titulo }) => titulo)));
  const semRequisito = conceitos.filter((c) => limpo(c.name) && !comRequisito.has(limpo(c.name)));
  const requisitos = categorias.flatMap((c) => c.requirements ?? []);
  const comOrigem = [...regras.values()].some(({ origem }) => origem);
  return blocos(
    "## 1. Visão geral",
    ...(visao.length > 0 ? visao : [falta("a visão geral, o cliente e quem usa", "01")]),
    "## 2. Requisitos funcionais",
    ...(categorias.length > 0 ? categorias.flatMap((categoria) => escreverCategoria(categoria, conceitos)) : [falta("os requisitos funcionais", "03")]),
    semRequisito.length > 0 && `### Conceitos ainda sem requisito\n\n${semRequisito.map((c) => `- ${sobreOConceito(c, `**${frase(c.name)}**`)}`).join("\n")}`,
    "## 3. Requisitos não funcionais",
    naoFuncionais.length > 0
      ? tabela(
          ["Requisito", "O que garante", "Como se confere", "Vale para"],
          naoFuncionais.map(({ id, categoria, nome, texto, medida, paraTodos, requisitos: ligados }) => [
            `${codigo(id)} ${celula(nome)}${categoria && ` (${categoria})`}`,
            celula(`${texto}.`), medida && celula(`${medida}.`), paraTodos ? "o sistema todo" : ligados.join(", ") || "ainda não diz",
          ]),
        )
      : falta("os requisitos não funcionais", "04"),
    "## 4. Regras de negócio",
    regras.size > 0
      ? tabela(
          ["Regra", "O que diz", "Tipo", ...(comOrigem ? ["De onde vem"] : []), "Requisitos"],
          [...regras].sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, { enunciado, tipo, origem }]) => [
            codigo(id), celula(enunciado), tipo, ...(comOrigem ? [celula(origem)] : []), requisitos.filter((r) => regrasDoRequisito(r).includes(id)).map((r) => r.id).join(", "),
          ]),
        )
      : falta("as regras de negócio", "04"),
  );
}

/** Os requisitos de uma categoria por conceito, cada um com os campos dele. Um relatório tem os campos só seus, pela `reportKey`. */
function gruposDe({ requirements, conceptFields }) {
  const campos = new Map(Object.entries(conceptFields ?? {}).map(([chave, valor]) => [limpo(chave), valor ?? []]));
  const grupos = new Map();
  for (const requisito of requirements ?? []) {
    const conceito = limpo(requisito.subConcept);
    const relatorio = limpo(requisito.reportKey);
    const chave = relatorio || conceito;
    const titulo = relatorio ? limpo(requisito.name) || "Relatório" : conceito;
    if (!grupos.has(chave)) grupos.set(chave, { titulo, requisitos: [], campos: campos.get(chave) ?? campos.get(conceito) ?? [] });
    grupos.get(chave).requisitos.push(requisito);
    campos.delete(chave);
  }
  for (const [titulo, valor] of campos) {
    if (valor.length > 0 && ![...grupos.values()].some((grupo) => grupo.titulo === titulo)) grupos.set(titulo, { titulo, requisitos: [], campos: valor });
  }
  // Quem não tem conceito vem antes do primeiro título: depois dele, pareceria ser do conceito anterior.
  return [...grupos.values()].sort((a, b) => (a.titulo !== "") - (b.titulo !== ""));
}

function escreverCategoria(categoria, conceitos) {
  return [
    `### ${frase(categoria.name)}`,
    paragrafos(categoria.description),
    ...gruposDe(categoria).flatMap(({ titulo, requisitos, campos }) => {
      const conceito = conceitos.find((c) => limpo(c.name) === titulo);
      return [
        titulo && `#### ${frase(titulo)}`,
        conceito && titulo && sobreOConceito(conceito),
        requisitos.length > 0 &&
          tabela(
            ["Requisito", "Ator", "Para quê", "Regras", "Não funcionais"],
            requisitos.map((r) => [`${codigo(r.id)} ${celula(r.name)}${r.postponed === true ? " *(fica para depois)*" : ""}`, celula(r.actor), celula(r.purpose), regrasDoRequisito(r).join(", "), (r.supplementaryIds ?? []).join(", ")]),
          ),
        requisitos.flatMap(observacoesDe).join("\n"),
        campos.length > 0 && `**Campos${titulo && ` de ${frase(titulo)}`}**`,
        campos.length > 0 && escreverCampos(campos),
      ];
    }),
  ];
}

const sobreOConceito = ({ description, context }, nome = "") =>
  [nome, limpo(description) && frase(description), limpo(context) && `Contexto: ${frase(context)}.`].filter(Boolean).join(nome ? " · " : " ");

/** O que sobrou no campo antigo de observações, fora as regras, e os campos do relatório de antes do dicionário. */
function observacoesDe({ id, nonFunctionalNotes, reportDictionary: relatorio }) {
  const notas = String(nonFunctionalNotes ?? "").split(/\r?\n/).map(limpo).filter((linha) => linha && !/^[\s•*·-]*RN\s*[-–—]?\s*\d/i.test(linha));
  for (const [nome, valor] of [["Filtros", relatorio?.filters], ["Colunas", relatorio?.displayFields], ["Totais", relatorio?.totals]]) {
    if (limpo(valor)) notas.push(`${nome}: ${limpo(valor)}`);
  }
  return notas.map((nota) => `- ${codigo(id)}: ${frase(nota.replace(/^[•*·-]\s*/, ""))}`);
}

function escreverCampos(campos) {
  // Na coluna de um relatório, o IACASE guarda no mesmo lugar os valores que aparecem no protótipo. O campo que era lista e virou
  // texto ainda tem as opções antigas guardadas, e a ferramenta não as mostra: elas não entram no documento.
  const valores = ({ type, reportUsage, options }) => {
    if (!limpo(options)) return "";
    if (["column", "totalization"].includes(reportUsage)) return `Exemplos: ${celula(options)}.`;
    return /select/.test(type) ? `Opções: ${celula(options)}.` : "";
  };
  const uso = (campo) => USO_NO_RELATORIO[campo.reportUsage] ?? [campo.required && "obrigatório", campo.readOnly && "só leitura"].filter(Boolean).join(", ");
  return tabela(
    ["Campo", "Tipo", "Uso", "Observação"],
    campos.map((campo) => [
      celula(campo.name), TIPOS_DE_CAMPO[campo.type] ?? celula(campo.type), uso(campo) || "opcional",
      [valores(campo), celula(campo.description)].filter(Boolean).join(" "),
    ]),
  );
}

// ---- docs/dominio.md ----

function escreverDominio(modelo) {
  const { subdominios, contextos, termos, maquinas, classesDoConceitual, ligacoesDosConceitos, classes } = modelo;
  const semFronteira = contextos.filter((c) => !limpo(c.owns) && !limpo(c.doesNotOwn)).map((c) => frase(c.nome));
  return blocos(
    "## 1. Subdomínios",
    subdominios.length > 0
      ? tabela(["Subdomínio", "Responsabilidade", "Classificação", "Justificativa"], subdominios.map((s) => [celula(s.name), celula(s.responsibility), limpo(s.type).toLowerCase(), celula(s.justification)]))
      : falta("os subdomínios", "05"),
    "## 2. Contextos delimitados",
    contextos.length > 0
      ? tabela(
          ["Contexto", "Subdomínio", "Possui", "Não possui", "Regras (RN)"],
          contextos.map((c) => [celula(c.nome), celula(subdominios.find(({ id }) => id === c.subdomainId)?.name), oQuePossui(c, modelo), celula(c.doesNotOwn), [...c.regras].sort().join(", ")]),
        )
      : falta("os contextos delimitados", "05"),
    semFronteira.length > 0 && falta(`o que possui e o que não possui ${semFronteira.length === contextos.length ? "cada contexto" : `cada um destes contextos: ${lista(semFronteira)}`}`, "05"),
    "## 3. Mapa de contexto",
    ...escreverMapa(modelo),
    "## 4. Linguagem ubíqua",
    termos.length > 0
      ? tabela(
          ["Termo", "Contexto", "Significado", "Nome no código", "Não use"],
          termos.map((t) => [celula(t.term), celula(t.context), celula(t.meaning), limpo(t.codeName) && codigo(t.codeName), celula(t.forbidden)]),
        )
      : falta("os termos da linguagem ubíqua", "05"),
    "## 5. Estados",
    ...(maquinas.length > 0
      ? maquinas.flatMap(escreverEstados)
      : ["Nenhuma entidade tem estados no modelo. Se alguma muda de situação, os estados dela entram pelo VargasCode IACASE (atividade 05)."]),
    // Com as classes prontas, o projeto que nunca teve o primeiro desenho não precisa mais dele.
    (classesDoConceitual.length > 0 || classes.length === 0) && "## 6. Modelo conceitual",
    classesDoConceitual.length > 0
      ? [
          `O primeiro desenho do domínio, só com o nome das classes e as multiplicidades.${classes.length > 0 ? " O que vale para o código é o `docs/analise/classes.md`, que partiu dele." : ""}`,
          desenharClasses(classesDoConceitual, ligacoesDosConceitos, true),
        ]
      : classes.length === 0 && falta("o modelo conceitual", "02"),
  );
}

function escreverMapa({ contextos, externos, relacoes }) {
  if (contextos.length === 0 && externos.length === 0) return [falta("os contextos e as ligações entre eles", "05")];
  const idDe = identificadores();
  const ids = new Map();
  const caixas = [
    ...contextos.map((c) => [c, idDe(c.nome), c.nome]),
    ...externos.map((e) => [e, idDe(e.name), `${limpo(e.name)} (sistema externo)`]),
  ].map(([lado, id, texto]) => {
    if (lado.id) ids.set(lado.id, id);
    return `${id}[${rotulo(texto)}]${externos.includes(lado) ? ":::externo" : ""}`;
  });
  const setas = relacoes.map(({ de, para, teams, form, channel, passes }) => {
    const texto = [limpo(teams), limpo(form)].filter(Boolean).join(", ") || limpo(passes);
    return `${ids.get(de.id)} ${channel === "Aviso" ? "-.->" : "-->"}${texto ? `|${rotulo(texto)}|` : ""} ${ids.get(para.id)}`;
  });
  const lado = ({ nome, externo }) => `${celula(nome)}${externo ? " (sistema externo)" : ""}`;
  const comAviso = relacoes.some(({ channel }) => channel === "Aviso");
  return [
    desenho("flowchart LR", [...caixas, ...setas, externos.length > 0 && "classDef externo stroke-dasharray:4 4"]),
    relacoes.length > 0 && `A seta vai de quem fornece para quem usa.${comAviso ? " Cheia: quem usa pergunta. Tracejada: quem fornece avisa." : ""}`,
    relacoes.length > 0
      ? tabela(
          ["Quem fornece", "Quem usa", "O que passa", "Pergunta ou aviso", "Entre os times", "Na fronteira", "Por quê"],
          relacoes.map((r) => [lado(r.de), lado(r.para), celula(r.passes), limpo(r.channel).toLowerCase(), limpo(r.teams).toLowerCase(), limpo(r.form).toLowerCase(), celula(r.reason)]),
        )
      : contextos.length + externos.length > 1 && falta("as ligações entre os contextos", "05"),
    externos.some((e) => limpo(e.description)) &&
      `Sistemas externos:\n\n${externos.map((e) => `- **${frase(e.name)}**${limpo(e.description) && `: ${frase(e.description)}`}`).join("\n")}`,
  ];
}

function escreverEstados({ entity, context, states, transitions }) {
  const idDe = identificadores();
  const ids = new Map((states ?? []).map((estado) => [estado.id, idDe(estado.name)]));
  // Sem `from`, o objeto nasce com a transição. Com um estado que foi apagado, ela não tem de onde sair.
  const setas = (transitions ?? []).filter((t) => ids.has(t.to) && (!t.from || ids.has(t.from)));
  const finais = (states ?? []).filter(({ id }) => setas.some((t) => t.to === id) && !setas.some((t) => t.from === id));
  const descricao = ({ event, condition, rules }) => [limpo(event), limpo(condition) && `[${limpo(condition)}]`, limpo(rules) && `(${limpo(rules)})`].filter(Boolean).join(" ");
  return [
    `### ${frase(entity)}${limpo(context) && ` (${frase(context)})`}`,
    ids.size > 0
      ? desenho("stateDiagram-v2", [
          "direction LR",
          ...(states ?? []).map((estado) => `state ${rotulo(estado.name)} as ${ids.get(estado.id)}`),
          ...setas.map((t) => `${t.from ? ids.get(t.from) : "[*]"} --> ${ids.get(t.to)}${descricao(t) && ` : ${semSinais(descricao(t), /[#;:"<>`\\]/g)}`}`),
          ...finais.map(({ id }) => `${ids.get(id)} --> [*]`),
        ])
      : falta(`os estados de ${frase(entity)}`, "05"),
  ];
}

// ---- docs/analise/classes.md ----

// `reference` é a seta tracejada do IACASE: sai da classe que guarda o id e vai até a raiz de outro agregado do mesmo contexto.
const LIGACOES = { generalization: "--|>", aggregation: "o--", composition: "*--", association_class_connector: "..", reference: "..>" };
const PROFUNDIDADE = { "aggregate root": 0, entity: 1, "value object": 2 };

function escreverClasses({ classes, ligacoesDasClasses, conceitual, contextos, contextoDe }) {
  if (classes.length === 0) return falta("as classes", "08");
  const porId = new Map(classes.map((classe) => [classe.id, classe]));
  const grupos = [...contextos, null].map((contexto) => ({ contexto, dele: classes.filter((classe) => contextoDe(classe.context) === contexto) }));
  // Enquanto há classe sem contexto, não dá para dizer que um contexto está vazio.
  const vazios = grupos.at(-1).dele.length > 0 ? [] : grupos.filter(({ contexto, dele }) => contexto && dele.length === 0).map(({ contexto }) => frase(contexto.nome));
  return blocos(
    conceitual && "O diagrama ainda é o modelo conceitual, só com o nome das classes.",
    ...grupos.filter(({ dele }) => dele.length > 0).flatMap(({ contexto, dele }) => {
      const raizDe = (classe) => (classe.category === "aggregate root" ? classe : porId.get(classe.aggregateId));
      // As classes de um agregado ficam juntas, com a raiz na frente; as que não dizem o agregado vão para o fim.
      const raizes = [...new Set(dele.map(raizDe).filter(Boolean))];
      const emOrdem = [...raizes.flatMap((r) => dele.filter((c) => raizDe(c) === r).sort((a, b) => (b === r) - (a === r))), ...dele.filter((c) => !raizDe(c))];
      const internas = ligacoesDasClasses.filter((l) => dele.includes(porId.get(l.sourceNodeId)) && dele.includes(porId.get(l.targetNodeId)));
      const queSaem = ligacoesDasClasses.filter((l) => dele.includes(porId.get(l.sourceNodeId)) && porId.has(l.targetNodeId) && !internas.includes(l));
      const linhasPara = (destinos) => destinos.map((l) => `- de ${codigo(porId.get(l.sourceNodeId).label)} para ${doContexto(porId.get(l.targetNodeId), contextoDe)}`).join("\n");
      const semSaber = queSaem.filter((l) => !contexto || !contextoDe(porId.get(l.targetNodeId).context));
      const queAtravessam = queSaem.filter((l) => !semSaber.includes(l));
      const copias = contexto && !conceitual ? copiasDe(emOrdem, classes, contexto, contextoDe) : [];
      const referencias = contexto && !conceitual ? [...new Set(internas.filter((l) => l.type === "reference").flatMap((l) => referenciasDe(porId.get(l.sourceNodeId), porId.get(l.targetNodeId), l.targetRole)))] : [];
      const nomes = (umas) => lista(umas.map((c) => codigo(c.label)));
      // Um objeto de valor pode servir a mais de um agregado. A entidade é sempre de um só.
      const [semCategoria, semAgregado] = [emOrdem.filter((c) => !limpo(c.category)), emOrdem.filter((c) => c.category === "entity" && !raizDe(c))];
      const semLugar = [semCategoria.length > 0 && `a categoria de ${nomes(semCategoria)}`, semAgregado.length > 0 && `o agregado de ${nomes(semAgregado)}`].filter(Boolean);
      const soltas = emOrdem.filter((c) => c.category === "value object" && !raizDe(c));
      return [
        `## ${contexto ? frase(contexto.nome) : "Classes sem contexto"}`,
        !contexto && falta("a que contexto, categoria e agregado cada uma destas classes pertence", "08"),
        contexto && !conceitual && tabela(["Classe", "Categoria", "Agregado"], emOrdem.map((c) => [codigo(c.label), limpo(c.category), raizDe(c) && codigo(raizDe(c).label)])),
        contexto && !conceitual && semLugar.length > 0 && falta(semLugar.join(" e "), "08"),
        contexto && soltas.length > 0 && `Objeto de valor sem agregado, como ${codigo(soltas[0].label)}, serve a mais de um.`,
        desenharClasses(emOrdem, internas, conceitual, raizDe),
        referencias.length > 0 && `Identificadores de outro agregado deste contexto, com a seta tracejada no diagrama e chave estrangeira no banco:\n\n${referencias.join("\n")}`,
        copias.length > 0 && `Identificadores de outro contexto, sem linha no diagrama e sem chave estrangeira no banco:\n\n${copias.join("\n")}`,
        queAtravessam.length > 0 &&
          `${conceitual ? "Linhas para outros contextos. Na atividade 08, cada uma dá lugar à cópia do identificador" : "Linhas que saem do contexto. No VargasCode IACASE, troque cada uma pela cópia do identificador"}:\n\n${linhasPara(queAtravessam)}`,
        semSaber.length > 0 && `Linhas que ficam fora do desenho até as duas classes terem contexto:\n\n${linhasPara(semSaber)}`,
      ];
    }),
    vazios.length > 0 && `Sem classe no diagrama: ${lista(vazios)}.`,
  );
}

/**
 * `Exemplar.obraId` guarda o `id` da `Obra`: o nome do atributo começa com o da classe de outro contexto e termina em "Id" ou "Ids". No meio pode
 * vir o papel dela, como em `pecaDaGarantiaId`.
 */
function copiasDe(classes, todas, contexto, contextoDe) {
  const chave = (texto) => emKebab(limpo(texto), Infinity) ?? "";
  const deFora = new Map(todas.filter((c) => contextoDe(c.context) && contextoDe(c.context) !== contexto).map((c) => [chave(c.label), c]));
  const daqui = new Set(classes.map((c) => chave(c.label)));
  return classes.flatMap((classe) =>
    (classe.attributes ?? []).flatMap(({ name }) => {
      const palavras = /^(.+)-ids?$/.exec(chave(name))?.[1].split("-") ?? [];
      // O nome mais comprido vence: `itemDoPedidoId` é de `ItemDoPedido`, e não de `Item`
      const alvo = palavras.map((_, i) => palavras.slice(0, palavras.length - i).join("-")).find((nome) => deFora.has(nome) || daqui.has(nome));
      return alvo && !daqui.has(alvo) ? [`- ${codigo(`${limpo(classe.label)}.${limpo(name)}`)} guarda o \`id\` de ${doContexto(deFora.get(alvo), contextoDe)}`] : [];
    }),
  );
}

/**
 * O atributo é o do papel que a outra classe faz ali, como `mecanicoId` para o papel `mecanico`. Sem papel, é o que tem as palavras do nome da
 * classe e termina em "Id": `exemplarAtribuidoId` é de `Exemplar`. Pode haver mais de um.
 */
function referenciasDe(classe, alvo, papel) {
  const palavras = (texto) => (emKebab(limpo(texto), Infinity) ?? "").split("-");
  const ids = (classe.attributes ?? []).map(({ name }) => ({ name, nome: palavras(name) })).filter(({ nome }) => /^ids?$/.test(nome.at(-1)));
  const doPapel = limpo(papel) ? ids.filter(({ nome }) => nome.slice(0, -1).join("-") === palavras(papel).join("-")) : [];
  const doNome = ids.filter(({ nome }) => palavras(alvo.label).every((palavra) => nome.includes(palavra)));
  // `ordemDaGarantiaId` é de `OrdemDeServico`: basta a primeira palavra, quando nenhum outro atributo serve
  const atributos = [doPapel, doNome, ids.filter(({ nome }) => nome[0] === palavras(alvo.label)[0])].find((achados) => achados.length > 0) ?? [];
  const origens = atributos.length > 0 ? atributos.map(({ name }) => `${limpo(classe.label)}.${limpo(name)}`) : [classe.label];
  return origens.map((origem) => `- ${codigo(origem)} guarda o \`id\` de ${codigo(alvo.label)}`);
}

const doContexto = (classe, contextoDe) => `${codigo(classe.label)} (${frase(contextoDe(classe.context)?.nome) || "sem contexto"})`;

function desenharClasses(classes, ligacoes, conceitual, raizDe) {
  const idDe = identificadores();
  const ids = new Map(classes.map((classe) => [classe.id, idDe(classe.label)]));
  const membro = (texto) => limpo(texto).replace(/[<>]/g, "~").replaceAll("{", "(").replaceAll("}", ")");
  const caixa = (classe) => {
    const membros = [
      limpo(classe.category) && `<<${limpo(classe.category)}>>`,
      ...(conceitual ? [] : (classe.attributes ?? []).filter((a) => limpo(a.name)).map((a) => membro(`${a.visibility ?? ""}${a.name}${limpo(a.type) && `: ${a.type}`}`))),
      ...(conceitual ? [] : (classe.methods ?? []).filter((m) => limpo(m.name)).map((m) => membro(`${m.visibility ?? ""}${m.name}(${limpo(m.parameters)}) ${limpo(m.returnType)}`))),
    ].filter(Boolean);
    const id = ids.get(classe.id);
    const abre = `class ${id}${id === limpo(classe.label) ? "" : `[${rotulo(classe.label)}]`}`;
    return membros.length > 0 ? [`${abre} {`, ...membros.map((m) => `  ${m}`), "}"] : [abre];
  };
  // O papel fica ao lado da multiplicidade, como no desenho do IACASE.
  const ponta = (...partes) => (partes.some((parte) => limpo(parte)) ? `${rotulo(partes.map(limpo).filter(Boolean).join(" "))} ` : "");
  const porId = new Map(classes.map((classe) => [classe.id, classe]));
  /** Como no IACASE: dentro do agregado, a associação aponta da raiz para a parte. O modelo conceitual não tem seta. */
  const tracoDe = (l) => {
    if (conceitual && l.type === "reference") return "--";
    const [de, para] = [porId.get(l.sourceNodeId), porId.get(l.targetNodeId)];
    if (conceitual || (l.type ?? "association") !== "association" || de === para || !raizDe(de) || raizDe(de) !== raizDe(para)) return LIGACOES[l.type] ?? "--";
    return PROFUNDIDADE[limpo(de.category)] > PROFUNDIDADE[limpo(para.category)] ? "<--" : "-->";
  };
  const linha = (l) => {
    const [origem, destino] = [ponta(l.sourceMultiplicity, l.sourceRole), ponta(l.targetMultiplicity, l.targetRole)];
    const nome = limpo(l.label) || (l.type === "association_class_connector" ? "classe associação" : "");
    return `${ids.get(l.sourceNodeId)} ${origem}${tracoDe(l)} ${destino}${ids.get(l.targetNodeId)}${nome && ` : ${semSinais(nome, /[#;:"<>`\\]/g)}`}`;
  };
  return desenho("classDiagram", ["direction LR", ...classes.flatMap(caixa), ...ligacoes.map(linha)]);
}

// ---- AGENTS.md ----

function escreverVisao({ nome, documento, cliente, usuarios }) {
  const partes = [["Para que serve", documento.generalVision], ["Cliente", cliente], ["Quem usa", usuarios]].filter(([, texto]) => limpo(texto));
  if (partes.length === 0) return completar("o que o sistema faz, para quem e quem o usa", "01");
  return [nome && `- **Sistema**: ${nome}`, ...partes.map(([rotuloDaParte, texto]) => `- **${rotuloDaParte}**: ${frase(texto)}`)].filter(Boolean).join("\n");
}

function escreverModulos(modelo) {
  const { contextos, relacoes } = modelo;
  if (contextos.length === 0) return completar("os contextos delimitados, que viram os módulos", "05");
  const nomeDe = ({ externo, nome, modulo }) => (externo ? `${celula(nome)} (sistema externo)` : codigo(modulo));
  const com = (canal, deste, outro, contexto) =>
    relacoes.filter((r) => r.channel === canal && r[deste].id === contexto.id).map((r) => `${nomeDe(r[outro])}${limpo(r.passes) && `: ${celula(r.passes)}`}`).join("<br>");
  return tabela(
    ["Módulo", "O que possui", "Pergunta a (fachada)", "Avisa (evento)"],
    contextos.map((c) => [`${codigo(c.modulo)} (${celula(c.nome)})`, oQuePossui(c, modelo), com("Pergunta", "para", "de", c), com("Aviso", "de", "para", c)]),
  );
}

function escreverGlossario({ termos, contextoDe }) {
  if (termos.length === 0) return completar("os termos da linguagem ubíqua", "05");
  return tabela(
    ["Termo", "Módulo", "Nome no código", "Não use"],
    termos.map((t) => [celula(t.term), contextoDe(t.context) && codigo(contextoDe(t.context).modulo), limpo(t.codeName) && codigo(t.codeName), celula(t.forbidden)]),
  );
}

// ---- Markdown e Mermaid ----

const blocos = (...partes) => partes.flat(Infinity).filter(Boolean).join("\n\n");
const falta = (oQue, atividade) => `*Falta no VargasCode IACASE: ${oQue} (atividade ${atividade}).*`;
const completar = (oQue, atividade) => `[completar no VargasCode IACASE: ${oQue}. Atividade ${atividade}.]`;
const codigo = (texto) => `\`${limpo(texto).replaceAll("`", "'")}\``;
/** "<nome>" no meio do texto sumiria da página do GitHub, como se fosse HTML. */
const semHtml = (texto) => texto.replace(/<(?=[a-z!/?])/gi, "\\<");
const linhasDoTexto = (texto) => String(texto ?? "").split(/\r?\n/).map(limpo).filter(Boolean).map(semHtml);
/** Numa linha só, depois de um rótulo ou de um título. */
const frase = (texto) => semHtml(limpo(texto));
const celula = (texto) => linhasDoTexto(texto).join("<br>");
/** Um parágrafo por linha. O que o texto começa por acaso com "#", ">" ou três crases não vira título, citação nem código. */
const paragrafos = (texto) => linhasDoTexto(texto).map((linha) => linha.replace(/^(?=[#>|=]|`{3}|~{3}|-{3}|\*{3}|_{3})/, "\\")).join("\n\n");

function tabela(titulos, linhas) {
  const linha = (celulas) => `| ${celulas.map((texto) => (texto || "—").replaceAll("|", "\\|")).join(" | ")} |`;
  return [linha(titulos), `|${"---|".repeat(titulos.length)}`, ...linhas.map(linha)].join("\n");
}

const desenho = (tipo, linhas) => ["```mermaid", tipo, ...linhas.filter(Boolean).map((linha) => `  ${linha}`), "```"].join("\n");
/** No Mermaid, o sinal que quebraria o desenho entra pelo código dele: `"` é `#34;`. */
const semSinais = (texto, sinais) => limpo(texto).replace(sinais, (sinal) => `#${sinal.codePointAt(0)};`);
const rotulo = (texto) => `"${semSinais(texto, /[#"<>`\\]/g)}"`;

const DO_MERMAID = new Set(["call", "callback", "class", "classdef", "click", "default", "direction", "end", "graph", "flowchart", "hide", "href", "link", "links", "namespace", "note", "scale", "state", "style", "subgraph"]);

/** "Em trânsito" vira `Em_transito`: o Mermaid não aceita espaço, hífen nem acento no nome de uma caixa. Dois nomes iguais ganham número. */
function identificadores() {
  const usados = new Set();
  return (texto) => {
    const letras = limpo(texto).normalize("NFD").replace(/\p{M}/gu, "").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
    const base = letras === "" || /^\d/.test(letras) || DO_MERMAID.has(letras.toLowerCase()) ? `n_${letras}` : letras;
    let id = base;
    for (let n = 2; usados.has(id.toLowerCase()); n++) id = `${base}_${n}`;
    usados.add(id.toLowerCase());
    return id;
  };
}
