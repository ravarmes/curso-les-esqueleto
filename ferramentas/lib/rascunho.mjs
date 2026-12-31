// O rascunho que o agente de IA escreve no projeto do VargasCode IACASE (docs/case/<SIGLA>-Projeto.json). O agente escreve o que é
// decisão: nomes, textos e ligações. Aqui entra o que é mecânico: ids, códigos, números e o lugar das classes no desenho. E o que não fecha
// vira erro, com o lugar e o que se aceita ali.
import { limpo, regrasCitadas } from "./case.mjs";
import { emKebab } from "./nomes.mjs";

const CORES = ["#fed7aa", "#bbf7d0", "#bfdbfe", "#fbcfe8", "#e9d5ff", "#a5f3fc", "#d9f99d", "#fef08a", "#fecaca", "#e2e8f0"];
const TIPO_DE_REGRA = ["Fato", "Restrição", "Ativador de ação", "Inferência", "Cálculo"];
const CATEGORIA_DE_RNF = ["Usabilidade", "Confiabilidade", "Desempenho", "Configurabilidade", "Segurança", "Implementação", "Interface", "Empacotamento", "Legal"];
const TIPO_DE_CAMPO = ["text", "number", "date", "datetime", "select", "select-filter", "multi-select", "multi-select-detail", "boolean", "textarea", "email", "image"];
const USO_NO_RELATORIO = ["filter", "column", "totalization"];
const TIPO_DE_SUBDOMINIO = ["Principal", "De suporte", "Genérico"];
const TIMES = ["Cliente e fornecedor", "Conformista", "Parceria", "Kernel compartilhado"];
const FORMA = ["Camada anticorrupção", "Linguagem publicada", "Serviço de host aberto"];
const CONVERSA = ["Pergunta", "Aviso"];
const CATEGORIA_DE_CLASSE = ["aggregate root", "entity", "value object"];
const TIPO_DE_LINHA = ["association", "generalization", "reference"];
/** O IACASE também desenha estes. O processo não os usa, e o que a pessoa desenhou não se recusa. */
const TIPO_DE_LINHA_DO_CASE = ["aggregation", "composition", "association_class_connector"];
const [OBJETO, TEXTO, OS_DOIS] = [["object"], ["string"], ["string", "object"]];

const dois = (numero) => String(numero).padStart(2, "0");
const chave = (texto) => limpo(texto).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const ehRelatorio = (categoria) => chave(categoria.name).includes("relatorio");

/**
 * Completa o projeto, no próprio objeto, e diz o que não fecha. Com erro, o objeto fica pela metade: não o grave.
 * `malFeitos` são os erros de formato, como um texto onde vai uma lista: com um deles, parte do arquivo nem foi lida.
 * @returns {{ erros: string[], malFeitos: string[], completados: number }}
 */
export function completarRascunho(projeto) {
  const erros = [];
  let completados = 0;
  const definir = (objeto, campo, valor) => {
    if (objeto[campo] === valor) return;
    objeto[campo] = valor;
    completados += 1;
  };
  const malFeitos = [];
  const lista = (dono, campo, tipos = OBJETO) => {
    const nome = dono.name ?? dono.label ?? dono.entity ?? dono.title ?? dono.id;
    const recusar = (motivo) => {
      malFeitos.push(`"${campo}"${nome ? ` de "${nome}"` : ""} ${motivo}`);
      erros.push(malFeitos.at(-1));
    };
    dono[campo] ??= [];
    if (!Array.isArray(dono[campo])) {
      recusar("precisa ser uma lista.");
      dono[campo] = [];
    }
    const serve = (item) => item !== null && !Array.isArray(item) && tipos.includes(typeof item);
    const ruim = dono[campo].findIndex((item) => !serve(item));
    if (ruim >= 0) {
      recusar(`tem ${JSON.stringify(dono[campo][ruim])} onde vai ${tipos === OBJETO ? "um item com campos, como no exemplo do roteiro da atividade" : "um texto"}.`);
      dono[campo] = dono[campo].filter(serve);
    }
    return dono[campo];
  };
  const umDe = (objeto, campo, aceitos, onde, obrigatorio = false) => {
    const valor = objeto[campo];
    if (valor === undefined || valor === null || valor === "") {
      if (obrigatorio) erros.push(`${onde}: falta "${campo}". Use ${aceitos.join(", ")}.`);
      return;
    }
    const certo = aceitos.find((aceito) => chave(aceito) === chave(valor));
    if (certo) definir(objeto, campo, certo);
    else erros.push(`${onde}: "${campo}" não pode ser "${valor}". Use ${aceitos.join(", ")}.`);
  };
  const texto = (objeto, campo, onde) => {
    if (!limpo(objeto[campo])) erros.push(`${onde}: falta "${campo}".`);
  };
  /** Dá um id a quem não tem, sempre o mesmo para o mesmo nome, e recusa dois iguais. */
  const comIds = (itens, prefixo, nomeDe) => {
    const usados = new Set();
    for (const item of itens) {
      if (!item.id) continue;
      if (usados.has(item.id)) erros.push(`Dois itens com o mesmo id "${item.id}": ${itens.filter(({ id }) => id === item.id).map(nomeDe).join(" e ")}.`);
      usados.add(item.id);
    }
    itens.forEach((item, i) => {
      if (item.id) return;
      const base = `${prefixo}-${emKebab(String(nomeDe(item) ?? "")) ?? i + 1}`;
      let id = base;
      for (let n = 2; usados.has(id); n += 1) id = `${base}-${n}`;
      usados.add(id);
      definir(item, "id", id);
    });
  };
  /** Onde o IACASE guarda um id, o rascunho pode trazer o nome. Devolve quem troca um pelo outro. */
  const acharPor = (itens, nomesDe, oQue) => (objeto, campo, onde) => {
    const valor = objeto[campo];
    if (!limpo(valor) || itens.some(({ id }) => id === valor)) return;
    const achados = itens.filter((item) => nomesDe(item).some((nome) => chave(nome) === chave(valor)));
    if (achados.length === 1) definir(objeto, campo, achados[0].id);
    else if (achados.length === 0) erros.push(`${onde}: "${campo}" aponta para "${valor}", e não há ${oQue} com esse nome.`);
    else erros.push(`${onde}: "${campo}" aponta para "${valor}", e há ${achados.length}. Escreva ${achados.map((item) => `"${nomesDe(item).at(-1)}"`).join(" ou ")}.`);
  };

  const doc = projeto.requirementsDoc;
  const conceitos = lista(projeto, "domainConcepts");
  const regras = lista(doc, "businessRules");
  const rnfs = lista(doc, "supplementaryRequirements");
  const categorias = lista(doc, "functionalCategories");
  const casos = lista(projeto, "useCases");
  const tarefas = lista(projeto, "scheduleTasks");
  const contextos = projeto.domainModel ? lista(projeto.domainModel, "contexts") : [];

  if (projeto.systemDescription) comIds(lista(projeto.systemDescription, "questions"), "pergunta", () => "");
  // Na tela, a dúvida no meio de um passo não se vê, e o critério vira teste do mesmo jeito.
  for (const caso of casos) {
    if (/a confirmar\s*:/i.test(JSON.stringify(caso))) erros.push(`Caso de uso "${caso.name}": tem "A confirmar" no texto. A pergunta vai para "questions", em "systemDescription"; no caso de uso fica só o que você supôs.`);
  }

  // Conceitos e o contexto de cada coisa, que o IACASE guarda pelo nome.
  comIds(conceitos, "conceito", (c) => c.name);
  comIds(contextos, "contexto", (c) => c.name);
  for (const [itens, oQue] of [[conceitos, "conceitos"], [contextos, "contextos"]]) {
    itens.forEach(({ name }, i) => {
      if (limpo(name) && itens.findIndex((outro) => chave(outro.name) === chave(name)) !== i) erros.push(`Há dois ${oQue} chamados "${name}", e o resto do projeto aponta para eles pelo nome. Junte os dois ou mude um dos nomes.`);
    });
  }
  const noContexto = (item, onde) => {
    if (!limpo(item.context) || contextos.length === 0) return;
    const achado = contextos.find((c) => chave(c.name) === chave(item.context));
    if (achado) definir(item, "context", achado.name);
    else erros.push(`${onde}: o contexto "${item.context}" não está em domainModel.contexts (${contextos.map((c) => c.name).join(", ")}).`);
  };
  for (const conceito of conceitos) {
    const onde = `Conceito "${conceito.name}"`;
    texto(conceito, "name", "Conceito");
    umDe(conceito, "category", ["Cadastro", "Processo"], onde, true);
    if (conceito.description === undefined) definir(conceito, "description", "");
    noContexto(conceito, onde);
  }

  // Regras e requisitos não funcionais: o número é de quem o escreveu, e nunca muda.
  // Nem o de quem foi apagado se repete: um critério ainda pode citar a regra antiga, e passaria a citar outra.
  const projetoEmTexto = JSON.stringify(projeto);
  const numerar = (itens, sigla, formato, citado) => {
    const numeros = itens.map(({ id }) => Number(/\d+/.exec(id ?? "")?.[0] ?? 0));
    let ultimo = [...projetoEmTexto.matchAll(citado)].reduce((maior, [, numero]) => Math.max(maior, Number(numero)), Math.max(0, ...numeros));
    itens.forEach((item, i) => definir(item, "id", formato(numeros[i] || (ultimo += 1))));
    itens.forEach(({ id }, i) => {
      if (itens.findIndex((outro) => outro.id === id) !== i) erros.push(`${sigla}: o número ${id} aparece duas vezes.`);
    });
  };
  numerar(regras, "Regras de negócio", (n) => `RN-${dois(n)}`, /\bRN\s*[-–—]?\s*(\d{1,3})\b/gi);
  numerar(rnfs, "Requisitos não funcionais", (n) => `RNF${dois(n)}`, /\bRNF\s*[-–—]?\s*(\d{1,3})\b/gi);
  for (const regra of regras) {
    texto(regra, "statement", regra.id);
    umDe(regra, "type", TIPO_DE_REGRA, regra.id);
  }
  for (const rnf of rnfs) {
    texto(rnf, "name", rnf.id);
    umDe(rnf, "category", CATEGORIA_DE_RNF, rnf.id, true);
    if (rnf.description === undefined) definir(rnf, "description", "");
  }
  const existeRegra = (id) => regras.some((regra) => regra.id === id);
  const citaRegras = (citadas, onde) => {
    for (const id of regrasCitadas(citadas ?? "")) if (!existeRegra(id)) erros.push(`${onde}: cita a ${id}, que não está nas regras de negócio.`);
  };

  // Requisitos: até o primeiro caso de uso, o número segue a ordem do documento, e quem aponta para um deles acompanha. Daí em diante ele não
  // muda mais, porque specs, ADRs e anotações o citam, e o novo recebe o próximo que ninguém teve. É a mesma conta do IACASE.
  const requisitos = categorias.flatMap((categoria) => lista(categoria, "requirements"));
  comIds(categorias, "categoria", (c) => c.name);
  const antigos = requisitos.map(({ id }) => id);
  antigos.forEach((id, i) => {
    if (id && antigos.indexOf(id) !== i) erros.push(`Requisitos: o número ${id} aparece duas vezes (${requisitos.filter((r) => r.id === id).map((r) => r.name).join(" e ")}).`);
  });
  const numeroFixo = casos.length > 0 || projeto.lastUseCaseNumber > 0 || projeto.lastRequirementNumber > 0;
  let ultimoRequisito = Math.max(0, projeto.lastRequirementNumber ?? 0, ...antigos.map(numeroDoRequisito));
  const ids = antigos.map((id, i) => (!numeroFixo ? `RF${dois(i + 1)}` : numeroDoRequisito(id) > 0 ? id : `RF${dois((ultimoRequisito += 1))}`));
  const numeroNovo = new Map(antigos.flatMap((id, i) => (id ? [[id, ids[i]]] : [])));
  requisitos.forEach((requisito, i) => definir(requisito, "id", ids[i]));
  // As perguntas e a origem das regras citam o requisito pelo número, no meio do texto
  const acompanhar = (objeto, campo) => {
    if (typeof objeto[campo] !== "string") return;
    const novo = objeto[campo].replace(/\bRF\d+\b/g, (id) => numeroNovo.get(id) ?? id);
    if (novo !== objeto[campo]) definir(objeto, campo, novo);
  };
  for (const pergunta of projeto.systemDescription?.questions ?? []) for (const campo of ["question", "answer"]) acompanhar(pergunta, campo);
  for (const regra of regras) for (const campo of ["statement", "source"]) acompanhar(regra, campo);
  acompanhar(doc, "generalVision");
  const acharRequisito = (valor, onde) => {
    if (numeroNovo.has(valor)) return numeroNovo.get(valor);
    const achados = requisitos.filter((r) => chave(r.name) === chave(valor));
    if (achados.length === 0) erros.push(`${onde}: não há requisito "${valor}".`);
    if (achados.length > 1) erros.push(`${onde}: há ${achados.length} requisitos com o nome "${valor}". Mude o nome de um deles.`);
    return achados[0]?.id ?? valor;
  };
  const trocarLista = (objeto, campo, trocar) => {
    const novos = lista(objeto, campo, TEXTO).map(trocar);
    if (novos.some((novo, i) => novo !== objeto[campo][i])) definir(objeto, campo, novos);
  };
  let relatorio = 0;
  for (const categoria of categorias) {
    if (categoria.description === undefined) definir(categoria, "description", "");
    const campos = categoria.conceptFields ?? {};
    for (const requisito of categoria.requirements) {
      const onde = `${requisito.id} (${requisito.name})`;
      for (const campo of ["name", "actor", "purpose"]) texto(requisito, campo, onde);
      if (ehRelatorio(categoria)) {
        relatorio += 1;
        if (!requisito.reportKey) {
          const usada = () => categoria.requirements.some((r) => r.reportKey === `relatorio-${relatorio}`) || campos[`relatorio-${relatorio}`];
          while (usada()) relatorio += 1;
          definir(requisito, "reportKey", `relatorio-${relatorio}`);
          // Os campos do relatório podem ter vindo pelo nome dele.
          const porNome = Object.keys(campos).find((nome) => chave(nome) === chave(requisito.name));
          if (porNome) {
            campos[requisito.reportKey] = campos[porNome];
            delete campos[porNome];
          }
        }
        if (!requisito.subConcept) definir(requisito, "subConcept", requisito.name);
        noContexto(requisito, onde);
      } else {
        const conceito = conceitos.find((c) => chave(c.name) === chave(requisito.subConcept));
        if (conceito) definir(requisito, "subConcept", conceito.name);
        else if (chave(requisito.subConcept) !== "geral") erros.push(`${onde}: "subConcept" é "${requisito.subConcept ?? ""}", e não há conceito com esse nome.`);
      }
      for (const [campo, existe, oQue] of [["businessRuleIds", existeRegra, "regra"], ["supplementaryIds", (id) => rnfs.some((r) => r.id === id), "requisito não funcional"]]) {
        if (!requisito[campo]) continue;
        for (const id of lista(requisito, campo, TEXTO)) if (!existe(id)) erros.push(`${onde}: aponta para ${id}, e não há ${oQue} com esse número.`);
      }
      if (!requisito.linkedUseCaseIds) definir(requisito, "linkedUseCaseIds", []);
      lista(requisito, "linkedUseCaseIds", TEXTO);
    }
    const donoDe = (grupo) => categoria.requirements.find((r) => (ehRelatorio(categoria) ? r.reportKey === grupo : chave(r.subConcept) === chave(grupo)));
    // "aluno" e "Aluno" são o mesmo grupo. Se os dois existem, os campos se juntam: nenhum some.
    for (const grupo of Object.keys(campos)) {
      const certo = donoDe(grupo)?.subConcept;
      if (ehRelatorio(categoria) || !certo || certo === grupo) continue;
      campos[certo] = [...lista(campos, certo), ...lista(campos, grupo)];
      delete campos[grupo];
      const telas = categoria.conceptPrototypes;
      if (telas?.[grupo] && !telas[certo]) {
        telas[certo] = telas[grupo];
        delete telas[grupo];
      }
      completados += 1;
    }
    for (const grupo of Object.keys(campos)) {
      const onde = `Campos de "${grupo}"`;
      const doGrupo = lista(campos, grupo);
      if (!donoDe(grupo)) erros.push(`${onde}: nenhum requisito da categoria "${categoria.name}" ${ehRelatorio(categoria) ? 'tem esse "reportKey"' : "é desse conceito"}.`);
      comIds(doGrupo, `campo-${emKebab(grupo) ?? "x"}`, (c) => c.name);
      doGrupo.forEach(({ name }, i) => {
        if (limpo(name) && doGrupo.findIndex((outro) => chave(outro.name) === chave(name)) !== i) erros.push(`${onde}: o campo "${name}" aparece duas vezes.`);
      });
      for (const campo of doGrupo) {
        texto(campo, "name", onde);
        umDe(campo, "type", TIPO_DE_CAMPO, `${onde}, "${campo.name}"`, true);
        umDe(campo, "reportUsage", USO_NO_RELATORIO, `${onde}, "${campo.name}"`, ehRelatorio(categoria));
        for (const marca of ["required", "readOnly"]) if (typeof campo[marca] !== "boolean") definir(campo, marca, false);
        if (Array.isArray(campo.options)) definir(campo, "options", campo.options.join(", "));
      }
    }
  }

  // Modelo de Domínio.
  if (projeto.domainModel) {
    const modelo = projeto.domainModel;
    const subdominios = lista(modelo, "subdomains");
    const externos = lista(modelo, "externalSystems");
    const ligacoes = lista(modelo, "relations");
    const termos = lista(modelo, "glossary");
    const maquinas = lista(modelo, "stateMachines");
    comIds(subdominios, "subdominio", (s) => s.name);
    comIds(externos, "externo", (s) => s.name);
    comIds(termos, "termo", (t) => t.term);
    comIds(maquinas, "maquina", (m) => m.entity);
    for (const subdominio of subdominios) {
      texto(subdominio, "name", "Subdomínio");
      umDe(subdominio, "type", TIPO_DE_SUBDOMINIO, `Subdomínio "${subdominio.name}"`);
    }
    const noSubdominio = acharPor(subdominios, (s) => [s.name], "subdomínio");
    contextos.forEach((contexto) => {
      texto(contexto, "name", "Contexto");
      noSubdominio(contexto, "subdomainId", `Contexto "${contexto.name}"`);
      if (!/^#[0-9a-f]{6}$/i.test(contexto.color ?? "")) definir(contexto, "color", CORES.find((cor) => !contextos.some((c) => c.color === cor)) ?? CORES[0]);
    });
    const lados = [...contextos, ...externos];
    const noMapa = acharPor(lados, (l) => [l.name], "contexto nem sistema externo");
    const nomeNoMapa = (id) => lados.find((l) => l.id === id)?.name ?? id;
    for (const ligacao of ligacoes) {
      const onde = `Ligação ${nomeNoMapa(ligacao.supplierId)} → ${nomeNoMapa(ligacao.consumerId)}`;
      for (const lado of ["supplierId", "consumerId"]) {
        texto(ligacao, lado, onde);
        noMapa(ligacao, lado, onde);
      }
      umDe(ligacao, "teams", TIMES, onde);
      umDe(ligacao, "form", FORMA, onde);
      umDe(ligacao, "channel", CONVERSA, onde);
    }
    comIds(ligacoes, "ligacao", (l) => `${nomeNoMapa(l.supplierId)} ${nomeNoMapa(l.consumerId)}`);
    for (const termo of termos) {
      texto(termo, "term", "Linguagem ubíqua");
      noContexto(termo, `Termo "${termo.term}"`);
      if (termo.codeName && !/^[A-Za-z][A-Za-z0-9]*$/.test(termo.codeName)) erros.push(`Termo "${termo.term}": o nome no código, "${termo.codeName}", não pode ter acento, espaço nem hífen.`);
    }
    for (const maquina of maquinas) {
      const onde = `Estados de "${maquina.entity}"`;
      noContexto(maquina, onde);
      const estados = lista(maquina, "states", OS_DOIS);
      maquina.states = estados.map((estado) => (typeof estado === "string" ? { name: estado } : estado));
      comIds(maquina.states, `estado-${emKebab(maquina.entity ?? "") ?? "x"}`, (e) => e.name);
      const noEstado = acharPor(maquina.states, (e) => [e.name], "situação");
      for (const transicao of lista(maquina, "transitions")) {
        const nela = `${onde}, "${transicao.event}"`;
        if (transicao.from === null || transicao.from === "") delete transicao.from;
        texto(transicao, "to", nela);
        texto(transicao, "event", onde);
        noEstado(transicao, "from", nela);
        noEstado(transicao, "to", nela);
        citaRegras(transicao.rules, nela);
      }
      comIds(maquina.transitions, `transicao-${emKebab(maquina.entity ?? "") ?? "x"}`, (t) => t.event);
    }
  }

  // Casos de uso: UCnn, passos, o código dos desvios (3a) e o número dos critérios.
  let ultimoCaso = Math.max(0, projeto.lastUseCaseNumber ?? 0, ...casos.map(numeroDoCaso));
  for (const caso of casos) {
    const numero = numeroDoCaso(caso) || (ultimoCaso += 1);
    definir(caso, "id", `DCU${dois(numero)}`);
    definir(caso, "code", `UC${dois(numero)}`);
  }
  casos.forEach((caso, i) => {
    const onde = `${caso.code} (${caso.name})`;
    if (casos.findIndex((outro) => outro.id === caso.id) !== i) erros.push(`Casos de uso: o número ${caso.code} aparece duas vezes.`);
    for (const campo of ["name", "primaryActor"]) texto(caso, campo, onde);
    if (caso.summary === undefined) definir(caso, "summary", "");
    if (contextos.length > 0) texto(caso, "context", onde);
    noContexto(caso, onde);
    if (!Array.isArray(caso.actors)) definir(caso, "actors", [caso.primaryActor, ...String(caso.secondaryActor ?? "").split(",").map((ator) => ator.trim())].filter(Boolean));
    for (const campo of ["preConditions", "postConditions"]) for (const condicao of lista(caso, campo, TEXTO)) citaRegras(condicao, onde);
    /** O número do passo é a posição dele. Devolve o número novo de cada passo que já tinha um. */
    const numerarPassos = (dono, campo, nele) => {
      const novos = new Map();
      dono[campo] = lista(dono, campo, OS_DOIS).map((passo, k) => {
        if (typeof passo === "string") return { stepNumber: k + 1, action: passo };
        if (novos.has(passo.stepNumber)) erros.push(`${nele}: há dois passos com o número ${passo.stepNumber}. No passo novo, escreva só o texto, sem número.`);
        if (passo.stepNumber !== undefined) novos.set(passo.stepNumber, k + 1);
        return { ...passo, stepNumber: k + 1 };
      });
      for (const { action } of dono[campo]) citaRegras(action, nele);
      return novos;
    };
    const passoNovo = numerarPassos(caso, "mainFlow", onde);
    if (caso.mainFlow.length === 0) erros.push(`${onde}: falta o fluxo principal.`);
    const desvios = lista(caso, "alternativeFlows");
    for (const desvio of desvios) {
      const escrito = desvio.refStepNumber ?? Number(/^\d+/.exec(desvio.code ?? "")?.[0] ?? 0);
      // O desvio que já estava lá segue o passo dele. O novo já veio com a posição certa.
      const passo = (desvio.id && passoNovo.get(escrito)) || escrito;
      if (!caso.mainFlow.some(({ stepNumber }) => stepNumber === passo)) erros.push(`${onde}, desvio "${desvio.title}": "refStepNumber" é ${passo || "vazio"}, e o fluxo principal tem ${caso.mainFlow.length} passos.`);
      definir(desvio, "refStepNumber", passo);
      if (desvio.code && passo !== escrito) definir(desvio, "code", desvio.code.replace(/^\d+/, passo));
    }
    for (const desvio of desvios) {
      for (let letra = 97; !desvio.code; letra += 1) {
        const livre = `${desvio.refStepNumber}${String.fromCharCode(letra)}`;
        if (!desvios.some(({ code }) => code === livre)) definir(desvio, "code", livre);
      }
      const nele = `${onde}, desvio ${desvio.code}`;
      if (desvios.find(({ code }) => code === desvio.code) !== desvio) erros.push(`${nele}: o código aparece duas vezes.`);
      texto(desvio, "title", nele);
      numerarPassos(desvio, "steps", nele);
    }
    comIds(caso.alternativeFlows, `fluxo-${dois(numeroDoCaso(caso))}`, (f) => `f${f.code}`);
    const noFluxo = acharPor([...caso.alternativeFlows, { id: "main" }, { id: "rule" }], (f) => [f.code, f.title].filter(Boolean), "fluxo alternativo");
    const criterios = lista(caso, "acceptanceCriteria");
    let ultimo = Math.max(0, caso.lastCriterionNumber ?? 0, ...criterios.map((c) => c.number ?? 0));
    for (const criterio of criterios) {
      if (!criterio.number) definir(criterio, "number", (ultimo += 1));
      const nele = `Critério [${numeroDoCaso(caso)}.${criterio.number}]`;
      if (criterios.filter((c) => c.number === criterio.number).length > 1) erros.push(`${nele}: o número aparece duas vezes.`);
      for (const campo of ["given", "when", "then"]) texto(criterio, campo, nele);
      noFluxo(criterio, "origin", nele);
      if (Array.isArray(criterio.rules)) definir(criterio, "rules", criterio.rules.join(", "));
      if (criterio.rules === undefined) definir(criterio, "rules", "");
      citaRegras(criterio.rules, nele);
    }
    if (lista(caso, "linkedRequirementIds", TEXTO).length === 0) {
      const mesmoNome = requisitos.filter((r) => chave(r.name) === chave(caso.name));
      if (mesmoNome.length === 1) definir(caso, "linkedRequirementIds", [mesmoNome[0].id]);
      else erros.push(`${onde}: falta "linkedRequirementIds", e ${mesmoNome.length === 0 ? "nenhum requisito tem esse nome" : `há ${mesmoNome.length} requisitos com esse nome (${mesmoNome.map(({ id }) => id).join(" e ")}). Mude o nome de um deles`}.`);
    } else trocarLista(caso, "linkedRequirementIds", (valor) => acharRequisito(valor, onde));
  });
  for (const requisito of requisitos) {
    const ligados = casos.filter((caso) => caso.linkedRequirementIds.includes(requisito.id)).map(({ id }) => id);
    if (ligados.join() !== requisito.linkedUseCaseIds.join()) definir(requisito, "linkedUseCaseIds", ligados);
  }

  // Cronograma: o número da tarefa é a posição dela, e as datas são do motor do IACASE.
  // Os números e os nomes de antes são lidos primeiro: o laço os troca.
  const tarefasDeAntes = tarefas.map(({ id, name }, i) => ({ id, nome: chave(name), novo: dois(i + 1) }));
  tarefasDeAntes.forEach(({ id }, i) => {
    if (id && tarefasDeAntes.findIndex((outra) => outra.id === id) !== i) erros.push(`Cronograma: o número ${id} aparece em duas tarefas. Na tarefa nova, deixe sem "id".`);
  });
  tarefas.forEach((tarefa, i) => {
    const onde = `Tarefa "${tarefa.name}"`;
    texto(tarefa, "name", "Tarefa");
    definir(tarefa, "id", dois(i + 1));
    const antes = (valor) => {
      const achadas = tarefasDeAntes.some(({ id }) => id && id === valor) ? tarefasDeAntes.filter(({ id }) => id === valor) : tarefasDeAntes.filter(({ nome }) => nome === chave(valor));
      if (achadas.length !== 1) erros.push(`${onde}: depende de "${valor}", e ${achadas.length === 0 ? "não há tarefa com esse nome" : `há ${achadas.length} tarefas com esse nome`}.`);
      return achadas[0]?.novo ?? valor;
    };
    const predecessoras = tarefa.predecessors ? lista(tarefa, "predecessors", OS_DOIS) : lista(tarefa, "dependencies", TEXTO);
    tarefa.predecessors = predecessoras.map((p) => {
      const { taskId, type = "FS", lagDays = 0 } = typeof p === "string" ? { taskId: p } : p;
      return { taskId: antes(taskId), type, lagDays };
    });
    tarefa.dependencies = tarefa.predecessors.map(({ taskId }) => taskId);
    if (tarefa.linkedRequirementIds) trocarLista(tarefa, "linkedRequirementIds", (valor) => acharRequisito(valor, onde));
    // O projeto antigo guarda um requisito só, e o número dele vai também no nome da tarefa.
    if (tarefa.linkedRequirementId) definir(tarefa, "linkedRequirementId", acharRequisito(tarefa.linkedRequirementId, onde));
    if (tarefa.name) acompanhar(tarefa, "name");
    for (const [campo, valor] of Object.entries({ assignedResourceIds: [], startDate: projeto.startDate, durationHours: 8, priority: "Média", status: "Pendente", constraintType: "ASAP", schedulingMode: "auto" })) {
      if (tarefa[campo] === undefined) definir(tarefa, campo, valor);
    }
  });
  const esperaPor = (id, alvo, vistas = new Set()) => (tarefas.find((t) => t.id === id)?.dependencies ?? []).some((outra) => outra === alvo || (!vistas.has(outra) && esperaPor(outra, alvo, vistas.add(outra))));
  const emCirculo = tarefas.filter(({ id }) => esperaPor(id, id));
  if (emCirculo.length > 0) erros.push(`Cronograma: ${emCirculo.map(({ name }) => `"${name}"`).join(", ")}: uma espera pela outra, em círculo, e nenhuma começa.`);

  projeto.classDiagram ??= { nodes: [], edges: [] };
  projeto.useCaseDiagram ??= { nodes: [], edges: [] };
  if (projeto.conceptualModel) {
    definir(projeto.conceptualModel, "isConceptual", true);
    completarClasses(projeto.conceptualModel, "conceitual", " do modelo conceitual");
  }
  completarClasses(projeto.classDiagram, "classe");
  return { erros, malFeitos, completados };

  /** O modelo conceitual e o diagrama de classes são dois desenhos com a mesma forma. No primeiro, a classe é só o nome. */
  function completarClasses(diagrama, prefixo, deQual = "") {
    const classes = lista(diagrama, "nodes");
    const linhas = lista(diagrama, "edges");
    for (const classe of classes) {
      if (!classe.label && classe.name) {
        definir(classe, "label", classe.name);
        delete classe.name;
      }
      if (!classe.type) definir(classe, "type", "uml_class");
    }
    comIds(classes, prefixo, (c) => (classes.filter((outra) => outra.label === c.label).length > 1 ? `${c.context} ${c.label}` : c.label));
    const nomes = (c) => [c.label, `${c.context}/${c.label}`];
    const naClasse = acharPor(classes, nomes, "classe");
    for (const classe of classes) umDe(classe, "category", CATEGORIA_DE_CLASSE, `Classe "${classe.label}"${deQual}`);
    const raizes = acharPor(classes.filter((c) => c.category === "aggregate root"), nomes, "raiz de agregado");
    for (const classe of classes) {
      const onde = `Classe "${classe.label}"${deQual}`;
      texto(classe, "label", `Classe${deQual}`);
      // No modelo conceitual o nome é o do negócio, com acento e espaço.
      if (!deQual && classe.label && !/^[A-Za-z][A-Za-z0-9]*$/.test(classe.label)) erros.push(`${onde}: o nome não pode ter acento, espaço nem hífen.`);
      noContexto(classe, onde);
      raizes(classe, "aggregateId", onde);
      classe.attributes = lista(classe, "attributes", OS_DOIS).map((atributo) => (typeof atributo === "string" ? lerAtributo(atributo, onde) : atributo)).filter(Boolean);
      classe.methods = lista(classe, "methods", OS_DOIS).map((metodo) => (typeof metodo === "string" ? lerMetodo(metodo, onde) : metodo)).filter(Boolean);
      if (deQual && classe.attributes.length + classe.methods.length > 0) erros.push(`${onde}: ali só vão o nome e as linhas. Atributos e métodos são do diagrama de classes, em "classDiagram".`);
      for (const atributo of classe.attributes) {
        texto(atributo, "name", `${onde}, atributo`);
        texto(atributo, "type", `${onde}, atributo "${atributo.name}"`);
        atributo.visibility ??= "-";
      }
      for (const metodo of classe.methods) {
        texto(metodo, "name", `${onde}, método`);
        metodo.visibility ??= "+";
        metodo.parameters ??= "";
        metodo.returnType ??= "";
      }
      comIds(classe.attributes, `${classe.id}-a`, (a) => a.name);
      comIds(classe.methods, `${classe.id}-m`, (m) => m.name);
    }
    const rotulo = (id) => classes.find((c) => c.id === id)?.label ?? id;
    for (const linha of linhas) {
      const onde = `Linha ${rotulo(linha.sourceNodeId)} → ${rotulo(linha.targetNodeId)}${deQual}`;
      for (const ponta of ["sourceNodeId", "targetNodeId"]) {
        texto(linha, ponta, onde);
        naClasse(linha, ponta, onde);
      }
      if (!linha.type) definir(linha, "type", "association");
      if (TIPO_DE_LINHA_DO_CASE.includes(linha.type)) continue;
      umDe(linha, "type", TIPO_DE_LINHA, onde);
      if (linha.type === "generalization") continue;
      const [origem, destino] = linha.type === "reference" ? ["*", "1"] : ["1", "*"];
      // Vazia é escolha: a pessoa apagou no IACASE.
      if (linha.sourceMultiplicity === undefined) definir(linha, "sourceMultiplicity", origem);
      if (linha.targetMultiplicity === undefined) definir(linha, "targetMultiplicity", destino);
    }
    comIds(linhas, deQual ? "linha-conceitual" : "linha", (l) => `${rotulo(l.sourceNodeId)} ${rotulo(l.targetNodeId)}`);
    completados += posicionar(classes, linhas, contextos.map((c) => c.name), diagrama.isConceptual === true);
  }

  function lerAtributo(escrito, onde) {
    const [, visibility = "-", name, type] = /^\s*([+\-#])?\s*(\w+)\s*:\s*(\S.*?)\s*$/.exec(escrito) ?? [];
    if (name) return { visibility, name, type };
    erros.push(`${onde}: não entendi o atributo "${escrito}". Escreva como "dataPrevista: Date".`);
    return null;
  }

  function lerMetodo(escrito, onde) {
    const [, visibility = "+", name, parameters, returnType = ""] = /^\s*([+\-#])?\s*(\w+)\s*\(([^)]*)\)\s*(?::\s*(\S.*?))?\s*$/.exec(escrito) ?? [];
    if (name) return { visibility, name, parameters: parameters.trim(), returnType };
    erros.push(`${onde}: não entendi o método "${escrito}". Escreva como "emprestar(alunoId: String): void".`);
    return null;
  }
}

const numeroDoRequisito = (id) => Number(/^RF(\d+)$/.exec(id ?? "")?.[1] ?? 0);
const numeroDoCaso = ({ code, id }) => Number(/\d+/.exec(code ?? "")?.[0] ?? /\d+/.exec(id ?? "")?.[0] ?? 0);

/**
 * O número do que saiu desde o último commit não vai para outro: o que o cita passaria a dizer outra coisa. O IACASE guarda isso quando se
 * apaga na tela; aqui é quando a IA tira do arquivo.
 */
export function guardarNumeros(antes, projeto) {
  if (!(antes?.useCases?.length > 0 || antes?.lastUseCaseNumber > 0 || antes?.lastRequirementNumber > 0)) return;
  for (const [campo, numeros] of [
    ["lastRequirementNumber", (p) => requisitosDe(p).map(({ id }) => numeroDoRequisito(id))],
    ["lastUseCaseNumber", (p) => (p.useCases ?? []).map(numeroDoCaso)],
  ]) {
    const maior = Math.max(0, antes[campo] ?? 0, ...numeros(antes));
    if (maior > Math.max(0, projeto[campo] ?? 0, ...numeros(projeto))) projeto[campo] = maior;
  }
}

/**
 * Põe no desenho as classes que não têm lugar, à direita das que já têm: um contexto ao lado do outro, a raiz à esquerda e as classes do
 * agregado dela à direita, em colunas: primeiro as que a raiz liga, depois as que estas ligam. Devolve quantas colocou.
 */
function posicionar(classes, linhas, contextos, soNomes) {
  const semLugar = classes.filter((c) => !Number.isFinite(c.x) || !Number.isFinite(c.y));
  for (const classe of classes) {
    classe.width ??= soNomes ? 160 : 200;
    classe.height ??= soNomes ? 60 : 90;
  }
  if (semLugar.length === 0) return 0;
  // O IACASE estica a caixa até caber o texto: a conta aproxima o tamanho que ela vai ter.
  const linhasDe = (c) => [...c.attributes.map((a) => `+ ${a.name}: ${a.type}`), ...c.methods.map((m) => `+ ${m.name}(${m.parameters}): ${m.returnType}`)];
  const largura = (c) => (soNomes ? 160 : Math.max(200, ...linhasDe(c).map((linha) => linha.length * 7 + 24)));
  const altura = (c) => (soNomes ? 60 : Math.max(90, 74 + linhasDe(c).length * 18));
  const comLugar = classes.filter((c) => !semLugar.includes(c));
  const ESPACO = 130;
  let x = comLugar.length === 0 ? 40 : Math.max(...comLugar.map((c) => c.x + largura(c))) + ESPACO;
  const empilhar = (coluna, topo = 40) => {
    let y = topo;
    for (const classe of coluna) {
      Object.assign(classe, { x, y });
      y += altura(classe) + 50;
    }
    return y;
  };
  const avancar = (coluna) => (x += Math.max(...coluna.map(largura)) + ESPACO);
  const ordem = [...contextos, ...new Set(semLugar.map((c) => c.context).filter((nome) => !contextos.includes(nome)))];
  for (const contexto of ordem) {
    const dele = semLugar.filter((c) => c.context === contexto);
    if (soNomes) {
      // Três por coluna, e uma coluna sim, outra não, começa mais embaixo: sobra passagem para as linhas.
      for (let i = 0; i < dele.length; i += 3) {
        empilhar(dele.slice(i, i + 3), i % 2 === 0 ? 40 : 95);
        avancar(dele.slice(i, i + 3));
      }
      desembaracar(dele, linhas);
      continue;
    }
    // Cada agregado é uma faixa. Duas faixas, uma embaixo da outra, deixam o desenho menos comprido.
    const raizes = dele.filter((c) => c.category === "aggregate root");
    const soltas = dele.filter((c) => !raizes.includes(c) && !raizes.some((raiz) => c.aggregateId === raiz.id));
    const colunasDe = (raiz) => {
      let faltam = dele.filter((c) => c !== raiz && c.aggregateId === raiz.id);
      const colunas = [[raiz]];
      while (faltam.length > 0) {
        const ligadas = faltam.filter((c) => linhas.some((l) => l.targetNodeId === c.id && colunas.at(-1).some((d) => d.id === l.sourceNodeId)));
        colunas.push(ligadas.length > 0 ? ligadas : faltam);
        faltam = faltam.filter((c) => !colunas.at(-1).includes(c));
      }
      return colunas;
    };
    const alturaDe = (coluna) => coluna.reduce((soma, c) => soma + altura(c) + 50, -50);
    for (let i = 0; i < raizes.length; i += 2) {
      const par = raizes.slice(i, i + 2).map(colunasDe);
      const alturas = par.map((colunas) => Math.max(...colunas.map(alturaDe)));
      const topos = [40, 40 + alturas[0] + 80];
      for (let n = 0; n < Math.max(...par.map((colunas) => colunas.length)); n++) {
        // No meio da faixa, a raiz abre as linhas em leque, e elas não passam por cima das outras caixas.
        par.forEach((colunas, j) => colunas[n] && empilhar(colunas[n], topos[j] + Math.round((alturas[j] - alturaDe(colunas[n])) / 2)));
        avancar(par.flatMap((colunas) => colunas[n] ?? []));
      }
    }
    if (soltas.length > 0) {
      empilhar(soltas);
      avancar(soltas);
    }
  }
  return semLugar.length;
}

/** As caixas do modelo conceitual têm o mesmo tamanho: troca duas de lugar enquanto isso tira uma linha de cima de uma caixa ou encurta as linhas. */
function desembaracar(caixas, linhas) {
  const caixaDe = (id) => caixas.find((c) => c.id === id);
  const pares = linhas.map((l) => [caixaDe(l.sourceNodeId), caixaDe(l.targetNodeId)]).filter(([a, b]) => a && b && a !== b);
  const passaPor = (a, b, c) => {
    if (c === a || c === b) return false;
    for (let t = 0.02; t < 1; t += 0.02) {
      if (Math.abs(a.x + (b.x - a.x) * t - c.x) < 90 && Math.abs(a.y + (b.y - a.y) * t - c.y) < 40) return true;
    }
    return false;
  };
  const custo = () => pares.reduce((soma, [a, b]) => soma + Math.hypot(a.x - b.x, a.y - b.y) + 5000 * caixas.filter((c) => passaPor(a, b, c)).length, 0);
  const trocar = (a, b) => ([a.x, a.y, b.x, b.y] = [b.x, b.y, a.x, a.y]);
  let menor = custo();
  for (let mudou = true; mudou; ) {
    mudou = false;
    for (const [i, a] of caixas.entries()) {
      for (const b of caixas.slice(i + 1)) {
        trocar(a, b);
        const agora = custo();
        if (agora < menor - 1) [menor, mudou] = [agora, true];
        else trocar(a, b);
      }
    }
  }
}

/**
 * O modelo conceitual virou diagrama de classes: as caixas cresceram e ficariam umas sobre as outras. Se ninguém as arrastou desde o último
 * commit, elas perdem o lugar, para o desenho ser refeito.
 */
export function abrirEspacoNoDesenho(antes, depois) {
  const [conceitual, classes] = [antes?.classDiagram, depois.classDiagram];
  if (conceitual?.isConceptual !== true || !Array.isArray(conceitual.nodes) || !Array.isArray(classes?.nodes) || classes.isConceptual === true) return;
  const deAntes = classes.nodes.map((classe) => [classe, conceitual.nodes.find(({ id }) => id && id === classe?.id)]).filter(([, antiga]) => antiga);
  if (deAntes.some(([classe, antiga]) => classe.x !== antiga.x || classe.y !== antiga.y)) return;
  for (const [classe] of deAntes) for (const campo of ["x", "y", "width", "height"]) delete classe[campo];
}

const nomeDaTarefa = (p, id) => (p.scheduleTasks ?? []).find((t) => t.id === id)?.name ?? id;
const PARTES = [
  ["Projeto", (p) => [
    ["nome, datas e usuários", Object.entries(p).filter(([campo, valor]) => typeof valor !== "object" && !["id", "updatedAt", "lastUseCaseNumber", "lastRequirementNumber"].includes(campo)).sort()],
    ["visão geral", p.requirementsDoc?.generalVision ?? ""],
    ["ordem das tarefas", (p.scheduleTasks ?? []).map((t) => t.name)],
    ["tipo do diagrama de classes", p.classDiagram?.isConceptual === true ? "conceitual" : ""],
  ].filter(([, valor]) => valor.length > 0)],
  ["Perguntas", (p) => (p.systemDescription?.questions ?? []).map((q) => [q.question, q])],
  ["Categorias", (p) => (p.requirementsDoc?.functionalCategories ?? []).map((c) => [c.name, c.description ?? ""])],
  ["Pessoas", (p) => (p.resources ?? []).map((r) => [r.name, r])],
  ["Conceitos", (p) => (p.domainConcepts ?? []).map((c) => [c.name, c])],
  ["Requisitos", (p) => requisitosDe(p).map((r) => [r.name, { ...r, id: "", linkedUseCaseIds: [] }])],
  ["Campos", (p) => (p.requirementsDoc?.functionalCategories ?? []).flatMap((c) => Object.entries(c.conceptFields ?? {}).map(([nome, campos]) => [requisitosDe(p).find((r) => r.reportKey === nome)?.name ?? nome, campos]))],
  ["Regras", (p) => (p.requirementsDoc?.businessRules ?? []).map((r) => [r.id, r])],
  ["Não funcionais", (p) => (p.requirementsDoc?.supplementaryRequirements ?? []).map((r) => [r.id, r])],
  ["Subdomínios", (p) => (p.domainModel?.subdomains ?? []).map((s) => [s.name, s])],
  ["Contextos", (p) => (p.domainModel?.contexts ?? []).map(({ x, y, ...c }) => [c.name, c])],
  ["Sistemas externos", (p) => (p.domainModel?.externalSystems ?? []).map((s) => [s.name, s])],
  ["Mapa", (p) => (p.domainModel?.relations ?? []).map((l) => [`${nomeDoLado(p, l.supplierId)} → ${nomeDoLado(p, l.consumerId)}`, l])],
  ["Linguagem", (p) => (p.domainModel?.glossary ?? []).map((t) => [t.term, t])],
  ["Estados", (p) => (p.domainModel?.stateMachines ?? []).map((m) => [m.entity, { ...m, states: (m.states ?? []).map((e) => e.name) }])],
  ["Casos de uso", (p) => (p.useCases ?? []).map((u) => [`${u.code} ${u.name}`, u])],
  ["Modelo conceitual", (p) => [
    ...(p.conceptualModel?.nodes ?? []).map(({ x, y, width, height, ...c }) => [c.label, c]),
    ...(p.conceptualModel?.edges ?? []).map((l) => [`${nomeDaClasse(p.conceptualModel, l.sourceNodeId)} → ${nomeDaClasse(p.conceptualModel, l.targetNodeId)}`, l]),
  ]],
  ["Classes", (p) => (p.classDiagram?.nodes ?? []).map(({ x, y, width, height, ...c }) => [c.label, c])],
  ["Linhas", (p) => (p.classDiagram?.edges ?? []).map((l) => [`${nomeDaClasse(p.classDiagram, l.sourceNodeId)} → ${nomeDaClasse(p.classDiagram, l.targetNodeId)}`, l])],
  ["Tarefas", (p) => (p.scheduleTasks ?? []).map(({ id, startDate, endDate, ...t }) => [t.name, { ...t, predecessors: (t.predecessors ?? []).map(({ taskId, ...resto }) => ({ tarefa: nomeDaTarefa(p, taskId), ...resto })), dependencies: [] }])],
];
const requisitosDe = (p) => (p.requirementsDoc?.functionalCategories ?? []).flatMap((c) => c.requirements ?? []);
const nomeDoLado = (p, id) => [...(p.domainModel?.contexts ?? []), ...(p.domainModel?.externalSystems ?? [])].find((l) => l.id === id)?.name ?? id;
const nomeDaClasse = (diagrama, id) => (diagrama.nodes ?? []).find((c) => c.id === id)?.label ?? id;

/**
 * O que entrou, mudou e saiu entre dois projetos, parte por parte. O JSON é comprido demais para ler no git diff: é por esta lista que a
 * pessoa sabe o que avaliar.
 * @returns {{ parte: string, entrou: string[], mudou: string[], saiu: string[] }[]}
 */
export function oQueMudouNoRascunho(antes, depois) {
  return PARTES.map(([parte, ler]) => {
    const [a, d] = [antes ? ler(antes) : [], ler(depois)];
    const nomes = (itens) => new Set(itens.map(([nome]) => nome));
    const igual = (nome) => JSON.stringify(a.filter(([n]) => n === nome).map(([, v]) => v)) === JSON.stringify(d.filter(([n]) => n === nome).map(([, v]) => v));
    return {
      parte,
      entrou: [...nomes(d)].filter((nome) => !nomes(a).has(nome)),
      mudou: [...nomes(d)].filter((nome) => nomes(a).has(nome) && !igual(nome)),
      saiu: [...nomes(a)].filter((nome) => !nomes(d).has(nome)),
    };
  }).filter(({ entrou, mudou, saiu }) => entrou.length + mudou.length + saiu.length > 0);
}

/** As regras que o agente supôs: na origem, ele escreve "A confirmar". */
export const regrasAConfirmar = (projeto) => (projeto.requirementsDoc.businessRules ?? []).filter(({ source }) => /confirmar/i.test(source ?? ""));
