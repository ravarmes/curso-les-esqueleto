// As 15 atividades do processo: de quem é cada uma, em que ponto está neste projeto e o que falta. Tudo sai dos arquivos: o projeto do VargasCode
// IACASE, as ADRs, os módulos, as specs, as tarefas e o README. Quem usa: npm run atividade, e o agente de IA no começo de cada pedido.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { atributosSemColuna } from "./atributos.mjs";
import { abrirProjeto, EXEMPLO, jsonsDoCase, limpo, MODULOS, naoFuncionaisDoDocumento, regrasDoDocumento, requisitosDe, temExemplo } from "./case.mjs";
import { codigoDe, lerCriterios } from "./criterios.mjs";
import { ErroDeUso } from "./projeto.mjs";
import { casosDeUso, moduloDeCadaContexto } from "./specs.mjs";

/** `antes`: as atividades de que esta parte. Sem nada escrito nelas, não dá para começar; incompletas, a pessoa decide. */
export const ATIVIDADES = [
  { numero: "01", nome: "Descrever o sistema", quem: "você, no IACASE", roteiro: "01-descrever-o-sistema.md", antes: [], ler: [] },
  { numero: "02", nome: "Elaborar o modelo conceitual", quem: "você, no IACASE", roteiro: "02-modelo-conceitual.md", antes: ["01"], ler: ["docs/requisitos/descricao.md", "docs/dominio.md"] },
  { numero: "03", nome: "Levantar os requisitos", quem: "você, no IACASE", roteiro: "03-requisitos.md", antes: ["01", "02"], ler: ["docs/requisitos/descricao.md", "docs/requisitos/requisitos.md"] },
  { numero: "04", nome: "Identificar regras de negócio e requisitos não funcionais", quem: "você começa, o agente completa", roteiro: "04-regras.md", antes: ["01", "03"], ler: ["docs/requisitos/descricao.md", "docs/requisitos/requisitos.md"] },
  { numero: "05", nome: "Definir os contextos delimitados", quem: "você, no IACASE", roteiro: "05-contextos.md", antes: ["02", "03", "04"], ler: ["docs/requisitos/requisitos.md", "docs/dominio.md"] },
  { numero: "06", nome: "Elaborar o cronograma", quem: "você, no IACASE", roteiro: "06-cronograma.md", antes: ["03", "05"], ler: ["docs/requisitos/requisitos.md"] },
  { numero: "07", nome: "Elaborar os casos de uso", quem: "o agente", roteiro: "07-casos-de-uso.md", antes: ["03", "04", "05"], ler: ["docs/requisitos/requisitos.md", "docs/dominio.md"] },
  { numero: "08", nome: "Elaborar o diagrama de classes", quem: "o botão Gerar Classes e o agente", roteiro: "08-diagrama-de-classes.md", antes: ["05", "07"], ler: ["docs/dominio.md", "docs/requisitos/requisitos.md", "specs/"] },
  { numero: "09", nome: "Registrar as decisões de arquitetura", quem: "o agente lista, você escolhe", roteiro: "09-decisoes.md", antes: ["04", "05", "08"], ler: ["docs/requisitos/requisitos.md", "docs/dominio.md", "docs/analise/classes.md", "docs/nucleo.md", "docs/adr/"] },
  { numero: "10", nome: "Elaborar o modelo do banco", quem: "o agente", roteiro: "10-modelo-do-banco.md", antes: ["08", "09"], ler: ["docs/analise/classes.md", "docs/dominio.md", "docs/requisitos/requisitos.md", "docs/adr/", "contracts/db/README.md"] },
  { numero: "11", nome: "Especificar a fatia", quem: "o agente", roteiro: "11-especificar-a-fatia.md", antes: ["07", "08", "09", "10"], ler: [], porCaso: true },
  { numero: "12", nome: "Implementar a fatia com TDD", quem: "o agente, com o seu Aprovado em cada teste", roteiro: "12-implementar-a-fatia.md", antes: ["11"], ler: ["docs/nucleo.md"], porCaso: true },
  { numero: "13", nome: "Elaborar a interface gráfica", quem: "o agente, e você no navegador", roteiro: "13-interface-grafica.md", antes: ["11", "12"], ler: ["docs/telas.md", "docs/requisitos/requisitos.md"], porCaso: true },
  { numero: "14", nome: "Verificar a fatia", quem: "o agente revisa, você roda npm run verificar", roteiro: "14-verificar-a-fatia.md", antes: ["11", "12", "13"], ler: [], porCaso: true },
  { numero: "15", nome: "Implantar", quem: "você, nos painéis", roteiro: "15-implantar.md", antes: ["14"], ler: ["README.md"] },
];

const DAS_PESSOAS = ["01", "02", "03", "05", "06"];
const chave = (texto) => limpo(texto).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** "Ordem de Serviço" é a classe OrdemDeServico. */
const semSinais = (texto) => chave(texto).replace(/[^\p{L}\p{N}]/gu, "");
/** Cortado desta versão com o cliente: continua no documento, e ninguém pede tarefa nem caso de uso dele. */
const paraAgora = ({ postponed }) => postponed !== true;
const nomes = (itens, quantos = 5) => (itens.length > quantos ? `${itens.slice(0, quantos).join(", ")} e mais ${itens.length - quantos}` : itens.join(", "));
const contar = (n, um, muitos) => `${n} ${n === 1 ? um : muitos}`;
/** Um texto por falta, com os nomes de quem falta. */
const semIsto = (itens, um, muitos) => (itens.length > 0 ? [`${contar(itens.length, um, muitos)}: ${nomes(itens)}`] : []);

/**
 * @typedef {{ estado: "vazia" | "incompleta" | "pronta", feito: string, falta: string[], confira: string[] }} Situacao
 * @returns {{ projeto: string | null, situacoes: Map<string, Situacao>, fatias: ReturnType<typeof lerFatias>, agora: { frase: string, atividade: string, caso?: string, quem: string } | null, foraDaMain: { codigo: string, branch: string } | null, temExemplo: boolean }}
 */
export function lerAtividades(raiz) {
  const doAluno = jsonsDoCase(raiz).filter((arquivo) => arquivo !== EXEMPLO);
  if (doAluno.length > 1) throw new ErroDeUso(`Há mais de um projeto em docs/case/: ${doAluno.join(", ")}. Deixe um só.`);
  const projeto = doAluno[0] ? abrirProjeto(raiz, doAluno[0]) : null;
  const situacoes = new Map();
  const ver = { ...DO_IACASE, "09": verDecisoes, "10": verBanco };
  for (const [numero, situacao] of Object.entries(ver)) situacoes.set(numero, montar(projeto ? situacao(projeto, raiz) : { comecou: false, feito: "", falta: [] }));
  const fatias = projeto ? lerFatias(raiz, projeto) : [];
  situacoes.set("15", montar(verImplantacao(raiz)));
  return { projeto: projeto ? limpo(projeto.name) : null, situacoes, fatias, agora: proxima(projeto, situacoes, fatias), foraDaMain: prontaForaDaMain(raiz, fatias), temExemplo: temExemplo(raiz) };
}

/** A fatia terminada em cuja branch a pessoa ainda está: "Implementada" não quer dizer que ela já chegou à main. */
function prontaForaDaMain(raiz, fatias) {
  const head = join(raiz, ".git/HEAD");
  const branch = existsSync(head) ? /^ref: refs\/heads\/(\S+)/.exec(readFileSync(head, "utf8"))?.[1] : undefined;
  const pronta = branch ? fatias.find(({ codigo, implementada }) => implementada && branch.startsWith(`${codigo.toLowerCase()}-`)) : undefined;
  return pronta ? { codigo: pronta.codigo, branch } : null;
}

/** `confira` é o que pode estar certo: não impede a atividade de ficar pronta. */
const montar = ({ comecou, feito, falta, confira = [] }) => ({ estado: !comecou ? "vazia" : falta.length > 0 ? "incompleta" : "pronta", feito, falta, confira });

// ---- 01 a 08: o que está no projeto do IACASE ----

const conceitosDe = (projeto) => (projeto.domainConcepts ?? []).filter(({ name }) => limpo(name));
const classesDe = (diagrama) => (diagrama?.nodes ?? []).filter(({ type }) => type === "uml_class");

const DO_IACASE = {
  "01": (projeto) => {
    const { text, questions = [] } = projeto.systemDescription ?? {};
    const abertas = questions.filter(({ question, answer }) => limpo(question) && !limpo(answer)).length;
    return {
      comecou: Boolean(limpo(text)),
      feito: abertas > 0 ? contar(abertas, "pergunta à espera do cliente", "perguntas à espera do cliente") : "",
      falta: limpo(projeto.requirementsDoc.generalVision) ? [] : ["a frase que diz para que o sistema serve"],
    };
  },
  "02": (projeto) => {
    const conceitos = conceitosDe(projeto);
    // Os projetos de antes de o modelo conceitual ter o desenho dele o guardavam no diagrama de classes.
    const desenho = projeto.conceptualModel ?? (projeto.classDiagram?.isConceptual ? projeto.classDiagram : undefined);
    const classes = classesDe(desenho);
    const idDaClasse = new Map(classes.map((classe) => [semSinais(classe.label), classe.id]));
    const termos = projeto.domainModel?.glossary ?? [];
    // Pelo nome do conceito ou pelo nome que a linguagem ubíqua deu a ele no código
    const classeDe = ({ name }) => [name, ...termos.filter(({ term }) => chave(term) === chave(name)).map(({ codeName }) => codeName)].map((nome) => idDaClasse.get(semSinais(nome))).find(Boolean);
    const ligados = new Set((desenho?.edges ?? []).flatMap(({ sourceNodeId, targetNodeId }) => [sourceNodeId, targetNodeId]));
    const fora = conceitos.filter((conceito) => !classeDe(conceito));
    // O processo que não guarda registro próprio, como Entrega do Carro, é só uma operação de outro: não vira classe
    const cadastrosFora = fora.filter(({ category }) => category !== "Processo");
    const processosFora = fora.filter((conceito) => !cadastrosFora.includes(conceito)).map(({ name }) => name);
    const soltos = conceitos.filter((conceito) => conceito.category === "Processo" && classeDe(conceito) && !ligados.has(classeDe(conceito)));
    return {
      comecou: conceitos.length > 0,
      feito: `${contar(conceitos.length, "conceito", "conceitos")}, ${contar(desenho?.edges?.length ?? 0, "ligação", "ligações")}${classes.length > 0 && processosFora.length > 0 ? `, fora do desenho: ${nomes(processosFora)}` : ""}`,
      falta: [
        ...(classes.length === 0 && conceitos.length > 0 ? ["o desenho das ligações, no Modelo Conceitual"] : []),
        ...semIsto((classes.length === 0 ? [] : cadastrosFora).map(({ name }) => name), "conceito fora do desenho", "conceitos fora do desenho"),
        ...semIsto(soltos.map(({ name }) => name), "processo sem ligação", "processos sem ligação"),
      ],
    };
  },
  "03": (projeto) => {
    const requisitos = requisitosDe(projeto);
    const comRequisito = new Set(requisitos.map(({ subConcept }) => chave(subConcept)));
    const comCampos = new Set((projeto.requirementsDoc.functionalCategories ?? []).flatMap((c) => Object.entries(c.conceptFields ?? {}).filter(([, campos]) => campos?.length > 0).map(([nome]) => chave(nome))));
    const conceitos = conceitosDe(projeto);
    return {
      comecou: requisitos.length > 0,
      feito: contar(requisitos.length, "requisito", "requisitos"),
      falta: [
        ...semIsto(conceitos.filter(({ name }) => !comRequisito.has(chave(name))).map(({ name }) => name), "conceito sem requisito", "conceitos sem requisito"),
        ...semIsto(conceitos.filter(({ name }) => comRequisito.has(chave(name)) && !comCampos.has(chave(name))).map(({ name }) => name), "conceito sem campos", "conceitos sem campos"),
        ...semIsto(requisitos.filter(({ actor }) => !limpo(actor)).map(({ id }) => id), "requisito sem ator", "requisitos sem ator"),
      ],
    };
  },
  "04": (projeto) => {
    const regras = regrasDoDocumento(projeto);
    const naoFuncionais = naoFuncionaisDoDocumento(projeto);
    const aConfirmar = [...regras.values()].filter(({ origem }) => /confirmar/i.test(origem)).length;
    return {
      comecou: regras.size > 0,
      feito: `${contar(regras.size, "regra", "regras")}, ${contar(naoFuncionais.length, "requisito não funcional", "requisitos não funcionais")}${aConfirmar > 0 ? `, ${aConfirmar} a confirmar com o cliente` : ""}`,
      falta: [
        ...(naoFuncionais.length === 0 ? ["os requisitos não funcionais"] : []),
        ...semIsto(naoFuncionais.filter(({ medida }) => !medida).map(({ id }) => id), "requisito não funcional sem medida", "requisitos não funcionais sem medida"),
      ],
    };
  },
  "05": (projeto) => {
    const { contexts = [], relations = [], glossary = [] } = projeto.domainModel ?? {};
    return {
      comecou: contexts.length > 0,
      feito: `${contar(contexts.length, "contexto", "contextos")}, ${contar(relations.length, "ligação", "ligações")}, ${contar(glossary.length, "termo", "termos")}`,
      falta: [
        ...semIsto(conceitosDe(projeto).filter(({ context }) => !limpo(context)).map(({ name }) => name), "conceito sem contexto", "conceitos sem contexto"),
        ...(contexts.length > 1 && relations.length === 0 ? ["as ligações entre os contextos"] : []),
        ...(glossary.length === 0 ? ["a linguagem ubíqua"] : []),
      ],
    };
  },
  "06": (projeto) => {
    const tarefas = projeto.scheduleTasks ?? [];
    const requisitos = requisitosDe(projeto);
    const depois = requisitos.length - requisitos.filter(paraAgora).length;
    const fim = tarefas.map(({ endDate }) => endDate ?? "").sort().at(-1) ?? "";
    const dia = (data) => data.split("-").reverse().join("/");
    const equipe = new Set((projeto.resources ?? []).map(({ id }) => id));
    const comTarefa = new Set(tarefas.flatMap(requisitosDaTarefa));
    return {
      comecou: tarefas.length > 0,
      feito: `${contar(tarefas.length, "tarefa", "tarefas")}${depois > 0 ? `, ${contar(depois, "requisito fica para depois", "requisitos ficam para depois")}` : ""}`,
      falta: [
        ...semIsto(requisitos.filter(paraAgora).filter(({ id }) => !comTarefa.has(id)).map(({ id }) => id), "requisito sem tarefa", "requisitos sem tarefa"),
        ...semIsto(tarefas.filter(({ assignedResourceIds = [] }) => !assignedResourceIds.some((id) => equipe.has(id))).map(({ name }) => name), "tarefa sem ninguém", "tarefas sem ninguém"),
        ...(projeto.endDate && fim > projeto.endDate ? [`caber no prazo: o término calculado é ${dia(fim)}, e a data combinada, ${dia(projeto.endDate)}`] : []),
      ],
    };
  },
  "07": (projeto, raiz) => {
    const casos = projeto.useCases;
    const semCaso = requisitosSemCaso(projeto);
    const comCriterio = casos.filter(({ acceptanceCriteria }) => acceptanceCriteria?.length > 0);
    return {
      comecou: comCriterio.length > 0,
      feito: contar(casos.length, "caso de uso", "casos de uso"),
      falta: [
        ...[...semCaso].map(([contexto, requisitos]) => `${contexto}, ${contar(requisitos.length, "requisito sem caso de uso", "requisitos sem caso de uso")}: ${nomes(requisitos.map(({ id, name }) => `${id} ${name}`), 8)}`),
        ...semIsto(casos.filter((caso) => !comCriterio.includes(caso)).map(({ code }) => code), "caso de uso sem critério", "casos de uso sem critério"),
        ...semIsto(casos.filter(({ context }) => !limpo(context)).map(({ code }) => code), "caso de uso sem contexto", "casos de uso sem contexto"),
        ...(temExemplo(raiz) ? ["tirar o módulo de exemplo: npm run remover:exemplo"] : []),
      ],
    };
  },
  "08": (projeto) => {
    const classes = projeto.classDiagram?.isConceptual === true ? [] : classesDe(projeto.classDiagram);
    const comClasse = new Set(classes.map(({ context }) => chave(context)));
    return {
      comecou: classes.length > 0,
      feito: contar(classes.length, "classe", "classes"),
      falta: [
        ...semIsto(contextosParaAgora(projeto).filter(({ name }) => !comClasse.has(chave(name))).map(({ name }) => name), "contexto sem classe", "contextos sem classe"),
        ...semIsto(classes.filter(({ category }) => !category).map(({ label }) => label), "classe sem categoria", "classes sem categoria"),
        ...semIsto(classes.filter(({ category, aggregateId }) => category === "entity" && !aggregateId).map(({ label }) => label), "entidade sem raiz", "entidades sem raiz"),
      ],
    };
  },
};

/** O contexto de um requisito: o dele ou o do conceito a que pertence. */
function contextoDoRequisito(projeto) {
  const doConceito = new Map(conceitosDe(projeto).map(({ name, context }) => [chave(name), limpo(context)]));
  return ({ context, subConcept }) => limpo(context) || doConceito.get(chave(subConcept)) || "";
}

/** Sem o contexto em que todo requisito fica para depois: ele não tem classe nem módulo nesta entrega. O que não tem requisito nenhum continua. */
function contextosParaAgora(projeto) {
  const contextoDe = contextoDoRequisito(projeto);
  const dele = (nome) => requisitosDe(projeto).filter((requisito) => chave(contextoDe(requisito)) === chave(nome));
  return (projeto.domainModel?.contexts ?? []).filter(({ name }) => dele(name).length === 0 || dele(name).some(paraAgora));
}

/** Os requisitos que nenhum caso de uso atende, por contexto. */
function requisitosSemCaso(projeto) {
  const contextoDe = contextoDoRequisito(projeto);
  const atendidos = new Set(projeto.useCases.flatMap(({ linkedRequirementIds = [] }) => linkedRequirementIds));
  const porContexto = new Map();
  for (const requisito of requisitosDe(projeto).filter(paraAgora)) {
    if (atendidos.has(requisito.id)) continue;
    const contexto = contextoDe(requisito) || "Sem contexto";
    porContexto.set(contexto, [...(porContexto.get(contexto) ?? []), requisito]);
  }
  return porContexto;
}

// ---- 09, 10 e 15: o que está no repositório ----

/** As quatro primeiras ADRs já vêm com o esqueleto. */
const DO_ESQUELETO = 4;

function verDecisoes(_projeto, raiz) {
  const pasta = join(raiz, "docs/adr");
  const suas = (existsSync(pasta) ? readdirSync(pasta) : []).filter((nome) => Number(/^(\d{4})-.*\.md$/.exec(nome)?.[1] ?? 0) > DO_ESQUELETO);
  const propostas = suas.filter((nome) => /^- \*\*Status\*\*:\s*Proposta\s*$/m.test(readFileSync(join(pasta, nome), "utf8")));
  return {
    comecou: suas.length > 0,
    feito: contar(suas.length, "decisão sua", "decisões suas"),
    falta: semIsto(propostas.map((nome) => `ADR-${nome.slice(0, 4)}`), "decisão ainda como Proposta", "decisões ainda como Proposta"),
  };
}

function verBanco(projeto, raiz) {
  const contextos = [...moduloDeCadaContexto(raiz, contextosParaAgora(projeto))].map(([nome, modulo]) => ({ nome, modulo }));
  const comModulo = contextos.filter(({ modulo }) => existsSync(join(raiz, MODULOS, modulo)));
  const tabelas = projeto.databaseModel?.tables ?? [];
  const comTabela = new Set(tabelas.map(({ schema }) => schema));
  const semColuna = atributosSemColuna(projeto);
  const nomeDoAtributo = ({ classe, atributo }) => `${classe}.${atributo}`;
  return {
    comecou: comModulo.length > 0 && tabelas.length > 0,
    feito: contar(tabelas.length, "tabela", "tabelas"),
    falta: [
      ...semIsto(semColuna.filter(({ ehId }) => ehId).map(nomeDoAtributo), "id sem coluna", "ids sem coluna"),
      ...semIsto(contextos.filter((c) => !comModulo.includes(c)).map(({ nome }) => nome), "contexto sem módulo", "contextos sem módulo"),
      ...semIsto(comModulo.filter(({ modulo }) => !comTabela.has(modulo.replaceAll("-", "_"))).map(({ nome }) => nome), "contexto sem tabela", "contextos sem tabela"),
    ],
    confira: semIsto(semColuna.filter(({ ehId }) => !ehId).map(nomeDoAtributo), "atributo sem coluna com o nome dele", "atributos sem coluna com o nome deles"),
  };
}

function verImplantacao(raiz) {
  const leiaMe = join(raiz, "README.md");
  const endereco = existsSync(leiaMe) ? /^\|\s*Sistema\s*\|\s*<?(https?:\/\/[^\s|>]+)/m.exec(readFileSync(leiaMe, "utf8"))?.[1] : undefined;
  return { comecou: Boolean(endereco), feito: endereco ?? "", falta: [] };
}

// ---- 11 a 14: cada caso de uso ----

export const SEM_TITULO = "sem título";
/**
 * As tarefas de cada caso de uso no `tasks.md` de um contexto: uma seção `## UC01 · …`, e nela `### Atividade 12`, `13` e `14`.
 * @returns {Map<string, Map<string, { feitas: number, total: number, proxima: string | null }>>}
 */
export function lerTarefas(texto) {
  const casos = new Map();
  let doCaso = null;
  let daAtividade = null;
  for (const linha of texto.split(/\r?\n/)) {
    const caso = /^##\s+(UC\s*\d+)\b/i.exec(linha);
    if (caso) {
      doCaso = new Map();
      daAtividade = null;
      casos.set(codigoDe({ numero: Number(/\d+/.exec(caso[1])[0]) }), doCaso);
      continue;
    }
    if (/^##\s/.test(linha)) doCaso = daAtividade = null;
    const atividade = /^###\s+Atividade\s+(\d{2})\b/i.exec(linha);
    if (atividade && doCaso) {
      daAtividade = doCaso.get(atividade[1]) ?? { feitas: 0, total: 0, proxima: null };
      doCaso.set(atividade[1], daAtividade);
    }
    const tarefa = /^\s*[-*]\s+\[([ xX])\]\s+(T\d+)?/.exec(linha);
    if (!tarefa || !doCaso) continue;
    // Sem o título da atividade, não há como dizer onde a fatia está
    if (!daAtividade) doCaso.set(SEM_TITULO, (daAtividade = { feitas: 0, total: 0, proxima: null }));
    daAtividade.total += 1;
    if (tarefa[1] !== " ") daAtividade.feitas += 1;
    else daAtividade.proxima ??= tarefa[2] ?? null;
  }
  return casos;
}

function lerFatias(raiz, projeto) {
  const ler = (caminho) => (existsSync(join(raiz, caminho)) ? readFileSync(join(raiz, caminho), "utf8") : "");
  const pastas = existsSync(join(raiz, "specs")) ? readdirSync(join(raiz, "specs")) : [];
  const porSpec = new Map();
  const daSpec = (numero) => {
    if (!porSpec.has(numero)) {
      const pasta = pastas.find((nome) => nome.startsWith(`${numero}-`));
      porSpec.set(numero, {
        pasta: `specs/${pasta}`,
        plano: ler(`specs/${pasta}/plan.md`),
        tarefas: lerTarefas(ler(`specs/${pasta}/tasks.md`)),
        situacoes: new Map(lerCriterios(ler(`specs/${pasta}/spec.md`)).casos.map((caso) => [codigoDe(caso), caso.situacao])),
      });
    }
    return porSpec.get(numero);
  };
  const ordem = ordemDoCronograma(projeto);
  const adiados = casosAdiados(projeto);
  return casosDeUso(raiz)
    .filter(({ doExemplo }) => !doExemplo)
    .map(({ codigo, nome, contexto, modulo, fatia, spec }) => {
      const { pasta, plano, tarefas, situacoes } = daSpec(spec);
      const minhas = tarefas.get(codigo) ?? new Map();
      const semTitulo = minhas.has(SEM_TITULO);
      const especificada = new RegExp(`^##\\s+${codigo}\\b`, "m").test(plano) && minhas.size > 0 && !semTitulo;
      const passos = Object.fromEntries(["12", "13", "14"].map((numero) => [numero, minhas.get(numero) ?? { feitas: 0, total: 0, proxima: null }]));
      const implementada = situacoes.get(codigo) === "Implementada";
      return { codigo, nome, contexto, modulo, fatia, spec, pasta, especificada, semTitulo, passos, implementada, adiada: !implementada && adiados.has(codigo), ordem: ordem.get(codigo) ?? Infinity };
    })
    .sort((a, b) => a.ordem - b.ordem || (a.codigo < b.codigo ? -1 : 1));
}

/** Os casos de uso que só atendem requisitos marcados com "Fica para depois": foram escritos antes do corte. */
function casosAdiados(projeto) {
  const requisitos = requisitosDe(projeto);
  const atende = (caso) => requisitos.filter(({ id }) => caso.linkedRequirementIds?.includes(id));
  return new Set(projeto.useCases.filter((caso) => atende(caso).length > 0 && !atende(caso).some(paraAgora)).map(({ code }) => code));
}

/** O projeto antigo guarda um requisito só, ou o número dele no nome da tarefa. O IACASE faz a mesma conta. */
function requisitosDaTarefa({ name, linkedRequirementId, linkedRequirementIds }) {
  return linkedRequirementIds ?? [...(linkedRequirementId ? [linkedRequirementId] : []), ...(String(name ?? "").match(/\bRF\d+\b/g) ?? [])];
}

/** A posição de cada caso de uso no cronograma: pela tarefa que aponta para ele ou para um requisito dele. */
function ordemDoCronograma(projeto) {
  const emOrdem = [...(projeto.scheduleTasks ?? [])].sort((a, b) => String(a.startDate ?? "").localeCompare(String(b.startDate ?? "")));
  const ordem = new Map();
  for (const caso of projeto.useCases) {
    const posicao = emOrdem.findIndex((tarefa) => tarefa.linkedUseCaseId === caso.id || requisitosDaTarefa(tarefa).some((id) => caso.linkedRequirementIds?.includes(id)));
    if (posicao !== -1) ordem.set(caso.code, posicao);
  }
  return ordem;
}

/** Em que atividade a fatia está: a primeira das quatro que não terminou. */
export function atividadeDaFatia({ especificada, passos, implementada }) {
  if (implementada) return null;
  if (!especificada) return "11";
  return ["12", "13"].find((numero) => passos[numero].feitas < passos[numero].total) ?? "14";
}

// ---- A próxima frase ----

function proxima(projeto, situacoes, fatias) {
  const quem = (numero) => ATIVIDADES.find((a) => a.numero === numero).quem;
  const pedido = (numero, caso) => ({
    atividade: numero,
    ...(caso ? { caso } : {}),
    quem: quem(numero),
    // Na atividade da pessoa, a frase vem depois do trabalho dela.
    frase: `${DAS_PESSOAS.includes(numero) ? "Confira" : "Elabore"} a atividade ${numero}${caso ? ` do ${caso}` : ""}`,
  });
  if (!projeto) return pedido("01");
  const porFazer = fatias.filter(({ implementada, adiada }) => !implementada && !adiada);
  // A fatia que começou vem antes de uma pendência das primeiras: a equipe já decidiu seguir, e a tabela continua mostrando o que falta
  const emAndamento = porFazer.find(({ especificada }) => especificada);
  if (emAndamento) return pedido(atividadeDaFatia(emAndamento), emAndamento.codigo);
  const aberta = ATIVIDADES.slice(0, 10).find(({ numero }) => situacoes.get(numero).estado !== "pronta");
  if (aberta) return pedido(aberta.numero);
  if (porFazer.length > 0) return pedido("11", porFazer[0].codigo);
  return situacoes.get("15").estado === "pronta" ? null : pedido("15");
}

export const NAO_SEPARADAS = 'não estão separadas no tasks.md pelos títulos "### Atividade 12", "### Atividade 13" e "### Atividade 14"';

/**
 * Dá para começar esta atividade? `pare` traz o que impede; `incompletas`, o que falta de uma anterior e a pessoa decide.
 * @returns {{ atividade: typeof ATIVIDADES[number], fatia: ReturnType<typeof lerFatias>[number] | null, pare: string[], incompletas: string[] }}
 */
export function prepararAtividade(lidas, numero, codigo) {
  const atividade = ATIVIDADES.find((a) => a.numero === numero);
  if (!atividade) throw new ErroDeUso(`Não há atividade ${numero}. Elas vão de 01 a 15: rode npm run atividade para ver a lista.`);
  const { situacoes, fatias, projeto } = lidas;
  const pare = [];
  const incompletas = [];
  if (!projeto) {
    pare.push("ainda não há projeto seu em docs/case/. No VargasCode IACASE: Novo Projeto, preencher, Abrir › Escolher a pasta, a pasta deste repositório, Salvar aqui");
    return { atividade, fatia: null, pare, incompletas };
  }
  let fatia = null;
  if (atividade.porCaso) {
    if (!codigo) throw new ErroDeUso(`Falta dizer o caso de uso: npm run atividade -- ${numero} UC01`);
    fatia = fatias.find((f) => f.codigo === codigo) ?? null;
    if (!fatia) pare.push(`o ${codigo} não está em specs/. Ele tem caso de uso com critérios e contexto no IACASE? (atividade 07)`);
    else if (fatia.adiada) pare.push(`o ${codigo} só atende requisito marcado com Fica para depois. Entrou de novo nesta entrega? Desmarque no Documento de Requisitos, no IACASE, e gere a tarefa dele`);
  }
  if (numero === "15" && lidas.temExemplo) {
    pare.push("o módulo de exemplo ainda está aqui: rode npm run remover:exemplo e leve isso à main antes de publicar. Tirado depois, a API não sobe mais no banco que já o recebeu");
  }
  for (const anterior of atividade.antes) {
    const { nome } = ATIVIDADES.find((a) => a.numero === anterior);
    if (Number(anterior) >= 11 && Number(anterior) <= 14) {
      if (atividade.numero === "15") {
        if (!fatias.some(({ implementada }) => implementada)) pare.push("nenhuma fatia passou pela atividade 14 ainda");
      } else if (fatia && anterior === "11" && !fatia.especificada) {
        pare.push(fatia.semTitulo ? `as tarefas do ${fatia.codigo} ${NAO_SEPARADAS}` : `o ${fatia.codigo} ainda não tem plano e tarefas (atividade 11)`);
      }
      else if (fatia && anterior !== "11" && fatia.passos[anterior].feitas < fatia.passos[anterior].total) {
        incompletas.push(`atividade ${anterior}, ${fatia.passos[anterior].feitas} de ${contar(fatia.passos[anterior].total, "tarefa", "tarefas")} do ${fatia.codigo}`);
      }
      continue;
    }
    const { estado, falta } = situacoes.get(anterior);
    if (estado === "vazia") pare.push(`a atividade ${anterior}, ${nome}, ainda não foi feita`);
    else if (estado === "incompleta") incompletas.push(`atividade ${anterior}, ${nome}. Falta: ${falta.join("; ")}`);
  }
  return { atividade, fatia, pare, incompletas };
}
