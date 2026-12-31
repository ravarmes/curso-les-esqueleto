// Do projeto do VargasCode IACASE (docs/case/*.json) para um spec.md por contexto delimitado. O caso de uso escrito no IACASE é a
// especificação: aqui ele só muda de formato. Os documentos que saem do mesmo projeto estão em documentos.mjs.
// Quem usa: npm run specs, npm run criterios, npm run verificar, npm run novo:fatia e npm run remover:exemplo.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import {
  abrirProjeto, EXEMPLO, jsonsDoCase, lerTexto, limpo, linhaQueDifere, lista, MARCA, MODULOS, naoFuncionaisDoDocumento, PASTA_DO_CASE,
  regrasCitadas, regrasDoDocumento, requisitosDe, semCr, semPonto,
} from "./case.mjs";
import { escreverDocumentos, falhasDosDocumentos, planejarDocumentos } from "./documentos.mjs";
import { quebraDe } from "./marcadores.mjs";
import { emKebab } from "./nomes.mjs";
import { ErroDeUso, Mudancas, RAIZ } from "./projeto.mjs";

const REFERENCIA = / \((?:`RN[^()]*|fluxo [^()]*|regra ou limite)\)\.$/;

/**
 * Escreve o spec.md de cada contexto e os documentos. Só grava depois de conferir tudo: ou sai inteiro, ou nada muda.
 * @returns {{ lidos: string[], escritas: string[], documentos: string[], avisos: string[], deFora: number }}
 */
export function gerarSpecs(raiz = RAIZ) {
  const arquivos = jsonsDoCase(raiz);
  if (arquivos.length === 0) {
    throw new ErroDeUso(
      `Não há projeto do VargasCode IACASE em ${PASTA_DO_CASE}/. No IACASE, clique em Abrir, escolha a pasta deste repositório, e o projeto fica salvo aqui. Depois, rode de novo.`,
    );
  }
  const avisos = [];
  if (arquivos.every((arquivo) => arquivo === EXEMPLO)) {
    avisos.push(`em ${PASTA_DO_CASE}/ só há o projeto do exemplo. No IACASE, com o seu projeto aberto, clique em Abrir e escolha a pasta deste repositório. Depois, rode de novo.`);
  }
  const { contextos, sobras, sairam, deFora } = planejar(raiz, arquivos, avisos);
  const mudancas = new Mudancas(raiz);
  for (const contexto of contextos) {
    if (contexto.nomeAntigo) {
      avisos.push(`o contexto ${contexto.nomeAntigo} agora se chama ${contexto.nome}. A spec continua em ${contexto.pasta}${contexto.modulo === contexto.slug ? "" : `, e o módulo continua sendo ${MODULOS}/${contexto.modulo}`}.`);
    }
    const situacoes = new Map();
    for (const caso of contexto.casos) {
      const { anterior } = caso;
      if (!anterior) continue;
      situacoes.set(caso.numero, anterior.situacao);
      if (anterior.pasta !== contexto.pasta) {
        avisos.push(
          `o ${caso.codigo} mudou de ${anterior.pasta} para ${contexto.pasta}. Nos testes dele, troque "spec ${numeroDa(anterior.pasta)}" por ` +
            `"spec ${numeroDa(contexto.pasta)}", e leve o que é dele no plan.md e no tasks.md.`,
        );
      }
      if (anterior.situacao !== "Implementada") continue;
      const motivos = oQueMudou(caso, contexto.regras);
      if (motivos.length > 0) {
        situacoes.set(caso.numero, "Especificada");
        avisos.push(`o ${caso.codigo} voltou a Especificada: ${motivos.join(" ")}`);
        continue;
      }
      const texto = escreverCaso(caso, "");
      const outros = [
        fluxosDe(texto) !== anterior.fluxos && "um fluxo",
        condicoesDe(texto) !== anterior.condicoes && "uma pré ou pós-condição",
        citacoesDe(texto) !== anterior.citacoes && "a regra que um critério cita",
      ].filter(Boolean);
      if (outros.length > 0) {
        avisos.push(`o ${caso.codigo} continua Implementada, porque nenhum critério mudou, mas mudou no IACASE ${lista(outros)}. Confira se o código ainda faz o que está escrito.`);
      }
    }
    const novo = escreverSpec(contexto, situacoes);
    if (contexto.atual === null) mudancas.criar(contexto.caminho, novo);
    else if (semCr(contexto.atual) !== novo) mudancas.editar(contexto.caminho, (atual) => novo.replaceAll("\n", quebraDe(atual)));
  }
  avisos.push(...sairam.map(({ codigo, nome, pasta }) => `o ${codigo} (${nome}), que estava em ${pasta}, não está mais no IACASE. Se ele ainda vale, o arquivo é antigo: abra a pasta deste repositório no IACASE e confira.`));
  for (const { pasta, doExemplo, foiPara } of sobras) {
    if (doExemplo) avisos.push(sobrouDoExemplo(pasta));
    else if (foiPara.length > 0) avisos.push(`${pasta} não é mais de nenhum contexto do IACASE. Leve o que ainda serve do plan.md e do tasks.md para ${lista(foiPara)} e apague esta.`);
    else avisos.push(`${pasta} não é mais de nenhum contexto do IACASE. Se o que ela dizia saiu mesmo do projeto, apague esta pasta.`);
  }
  const documentos = planejarDocumentos(raiz, arquivos, modulosDe(contextos));
  escreverDocumentos(mudancas, documentos);
  avisos.push(...documentos.avisos);
  const { criados, editados } = mudancas.gravar();
  const gravados = [...criados, ...editados].sort();
  const ehSpec = (caminho) => contextos.some((contexto) => contexto.caminho === caminho);
  return { lidos: arquivos, escritas: gravados.filter(ehSpec), documentos: gravados.filter((caminho) => !ehSpec(caminho)), avisos, deFora };
}

/** Só os documentos, com o projeto que restou, para o npm run remover:exemplo. Sem nenhum, eles voltam a dizer o que falta fazer. */
export function gerarDocumentos(raiz = RAIZ) {
  const arquivos = jsonsDoCase(raiz);
  const documentos = planejarDocumentos(raiz, arquivos, modulosDe(planejar(raiz, arquivos, []).contextos));
  const mudancas = new Mudancas(raiz);
  escreverDocumentos(mudancas, documentos);
  return { ...mudancas.gravar(), avisos: documentos.avisos };
}

/** O que impede os documentos gerados de dizer o mesmo que o IACASE. O que não impede, mas alguém precisa olhar, entra em `avisos`. */
export function conferirDocumentos(raiz = RAIZ, avisos = []) {
  const arquivos = jsonsDoCase(raiz);
  try {
    const documentos = planejarDocumentos(raiz, arquivos, modulosDe(planejar(raiz, arquivos, []).contextos));
    if (documentos.arquivo) avisos.push(...documentos.avisos.filter((aviso) => !documentos.falhas.includes(aviso)));
    return falhasDosDocumentos(documentos);
  } catch (error) {
    // O erro do JSON já está entre as falhas das specs.
    if (error instanceof ErroDeUso) return [];
    throw error;
  }
}

const modulosDe = (contextos) => new Map(contextos.map(({ slug, modulo }) => [slug, modulo]));

/**
 * A pasta de cada contexto em `packages/modules`, pelo nome dele. Vale a que a spec diz: o contexto pode ter mudado de nome no IACASE depois de
 * o módulo existir.
 */
export function moduloDeCadaContexto(raiz, contextos) {
  const daSpec = new Map(specsDoProjeto(raiz).filter(({ doExemplo, modulo }) => !doExemplo && modulo).map(({ contexto, modulo }) => [emKebab(contexto), modulo]));
  return new Map(contextos.map(({ name }) => [name, daSpec.get(emKebab(name ?? "")) ?? emKebab(name ?? "")]).filter(([, modulo]) => modulo));
}

/** Os casos de uso das specs geradas, com o que o npm run novo:fatia precisa para escrever o teste. */
export function casosDeUso(raiz = RAIZ) {
  return specsDoProjeto(raiz).flatMap(({ numero, contexto, modulo, doExemplo, casos }) =>
    casos.map(({ codigo, nome, criterios }) => ({
      spec: String(numero).padStart(3, "0"),
      contexto,
      modulo: modulo ?? emKebab(contexto),
      doExemplo,
      codigo,
      nome,
      fatia: emKebab(nome, Infinity),
      criterios: criterios.map(([id, frase]) => ({
        id,
        // Sem os colchetes de um critério citado no meio da frase: no nome do teste, eles contariam como prova dele.
        frase: frase.replaceAll("**", "").replace(/\.$/, "").replace(/^D/, "d").replace(/\[(\d+\.\d+)\]/g, "$1"),
      })),
    })),
  );
}

/** O que impede o spec.md de ser a cópia fiel do IACASE. Vazio quando está tudo em dia, ou quando o projeto ainda não usa o IACASE. */
export function conferirSpecs(raiz = RAIZ) {
  const arquivos = jsonsDoCase(raiz);
  if (arquivos.length === 0) {
    return specsDoProjeto(raiz)
      .filter(({ gerada }) => gerada)
      .map(({ caminho, pasta, doExemplo }) => doExemplo ? sobrouDoExemplo(pasta) : `${caminho} saiu de um projeto do IACASE que não está mais em ${PASTA_DO_CASE}/. Abra a pasta deste repositório no IACASE e salve o projeto nela.`);
  }
  let plano;
  try {
    plano = planejar(raiz, arquivos, []);
  } catch (error) {
    if (error instanceof ErroDeUso) return [error.message];
    throw error;
  }
  // Apagar a pasta só depois do npm run specs: é ele que leva a situação dos casos de uso dela para a pasta nova.
  const falhas = plano.sobras.map(({ pasta, doExemplo }) => (doExemplo ? sobrouDoExemplo(pasta) : `${pasta} não é mais de nenhum contexto do IACASE. Rode npm run specs e siga os avisos.`));
  for (const contexto of plano.contextos) {
    if (contexto.atual === null) {
      falhas.push(`o contexto ${contexto.nome} está no IACASE e ainda não tem spec. Rode npm run specs.`);
      continue;
    }
    const certo = escreverSpec(contexto, new Map(casosDaSpec(contexto.atual).map((c) => [c.numero, c.situacao])));
    const onde = linhaQueDifere(certo, contexto.atual);
    if (onde === null) continue;
    falhas.push(
      `${contexto.caminho}, linha ${onde}: não é o que está em ${contexto.arquivo}. ` +
        "A spec não se edita: mude no VargasCode IACASE e rode npm run specs.",
    );
  }
  return falhas;
}

function sobrouDoExemplo(pasta) {
  return `${pasta} é do exemplo, e ${EXEMPLO} não está mais lá. Traga o arquivo de volta ou, se já não precisa do exemplo, rode npm run remover:exemplo.`;
}

/**
 * Os contextos do IACASE, cada um com a pasta dele e cada caso de uso com o que a spec já dizia dele. Também o que saiu do IACASE:
 * as pastas que não são mais de nenhum contexto e os casos de uso que sumiram.
 */
function planejar(raiz, arquivos, avisos) {
  const specs = specsDoProjeto(raiz);
  const porSlug = new Map();
  let deFora = 0;
  for (const arquivo of arquivos) {
    const { casos, regras, naoFuncionais, ficaram } = lerProjeto(raiz, arquivo, anterioresDe(specs, arquivo, arquivos), avisos);
    deFora += ficaram;
    for (const caso of casos) {
      const slug = emKebab(caso.contexto);
      if (!slug) throw new ErroDeUso(`${arquivo}: "${caso.contexto}", o contexto do ${caso.codigo}, precisa ter letras. Nada foi alterado.`);
      const existente = porSlug.get(slug);
      if (existente && existente.arquivo !== arquivo) {
        throw new ErroDeUso(
          `O contexto ${caso.contexto} aparece em dois projetos:\n  ${existente.arquivo}\n  ${arquivo}\n` +
            ([existente.arquivo, arquivo].includes(EXEMPLO)
              ? "Um deles é o exemplo do esqueleto. Rode npm run remover:exemplo e tente de novo. Nada foi alterado."
              : `Deixe em ${PASTA_DO_CASE}/ só o arquivo do seu projeto. Nada foi alterado.`),
        );
      }
      if (existente && existente.nome !== caso.contexto) {
        throw new ErroDeUso(`No IACASE, o mesmo contexto está escrito de dois jeitos: "${existente.nome}" e "${caso.contexto}". Escolha um. Nada foi alterado.`);
      }
      if (existente) existente.casos.push(caso);
      else porSlug.set(slug, { nome: caso.contexto, slug, arquivo, regras, naoFuncionais, casos: [caso] });
    }
  }

  const nomes = new Set([...porSlug.values()].map(({ nome }) => nome));
  const livres = new Set(specs.filter(({ gerada, contexto }) => !gerada || !nomes.has(contexto)));
  const tomar = (spec) => (livres.delete(spec), spec);
  let ultimo = Math.max(0, ...specs.map(({ numero }) => numero));
  const contextos = [...porSlug.values()].map((contexto) => {
    // A pasta é a do contexto de mesmo nome. Se ele mudou de nome no IACASE, é a que tem os casos de uso dele e ficou sem dono.
    // A do exemplo só serve ao exemplo: o npm run remover:exemplo apaga a pasta inteira.
    const serve = (s) => !s.gerada || s.doExemplo === (contexto.arquivo === EXEMPLO);
    const spec =
      specs.find((s) => s.gerada && s.contexto === contexto.nome && serve(s)) ??
      tomar([...livres].filter(serve).find((s) => s.nome === contexto.slug) ?? [...livres].filter(serve).find((s) => contexto.casos.some(({ anterior }) => anterior?.pasta === s.pasta)));
    if (spec && spec.texto !== null && !spec.gerada) {
      throw new ErroDeUso(
        `${spec.caminho} não foi gerada do IACASE, e este comando não apaga o que você escreveu.\n` +
          "Leve o que falta para o caso de uso no IACASE, apague o arquivo e rode de novo. Nada foi alterado.",
      );
    }
    const pasta = spec?.pasta ?? `specs/${String(++ultimo).padStart(3, "0")}-${contexto.slug}`;
    const nomeAntigo = spec?.gerada && spec.contexto !== contexto.nome ? spec.contexto : null;
    // O contexto que muda de nome fica no módulo que já existe, a menos que o nome antigo agora seja de outro contexto.
    const fica = spec?.modulo && !porSlug.has(spec.modulo) && existsSync(join(raiz, MODULOS, spec.modulo));
    return { ...contexto, modulo: fica ? spec.modulo : contexto.slug, pasta, caminho: `${pasta}/spec.md`, atual: spec?.texto ?? null, nomeAntigo };
  });
  const usadas = new Set(contextos.map(({ pasta }) => pasta));
  const ondeEsta = new Map(contextos.flatMap(({ pasta, casos }) => casos.flatMap(({ anteriores }) => anteriores.map((anterior) => [anterior, pasta]))));
  return {
    contextos,
    sobras: specs
      .filter((s) => s.gerada && !usadas.has(s.pasta))
      .map(({ pasta, doExemplo, casos }) => ({ pasta, doExemplo, foiPara: [...new Set(casos.map((caso) => ondeEsta.get(caso)).filter(Boolean))] })),
    sairam: specs.filter(({ doExemplo, pasta }) => !doExemplo || usadas.has(pasta)).flatMap(({ casos }) => casos).filter((caso) => !ondeEsta.has(caso)),
    deFora,
  };
}

/**
 * O que as specs já dizem de um caso de uso deste arquivo do IACASE. Se o arquivo mudou de nome, valem as que ficaram sem arquivo,
 * menos a do exemplo: a pasta dela sai com o npm run remover:exemplo. São duas quando ele mudou de contexto e a pasta antiga
 * ainda está lá; a primeira é a do contexto em que ele está agora ou, se esse mudou de nome, a que tem mais casos de uso: a pasta
 * em que dois contextos se juntaram tem os da que sobrou e mais os dela.
 */
function anterioresDe(specs, arquivo, arquivos) {
  const casosDe = (serve) => specs.filter(serve).flatMap(({ casos }) => casos);
  const deste = casosDe((s) => s.arquivo === arquivo);
  const semArquivo = casosDe((s) => !s.doExemplo && !arquivos.includes(s.arquivo));
  return (numero, contexto) => {
    const achados = [deste, semArquivo].map((casos) => casos.filter((caso) => caso.numero === numero)).find((casos) => casos.length > 0) ?? [];
    return achados.sort((a, b) => (b.contexto === contexto) - (a.contexto === contexto) || b.naSpec - a.naSpec || b.pasta.localeCompare(a.pasta));
  };
}

function specsDoProjeto(raiz) {
  const pasta = join(raiz, "specs");
  if (!existsSync(pasta)) return [];
  return readdirSync(pasta, { withFileTypes: true })
    .filter((e) => e.isDirectory() && /^\d{3}-/.test(e.name))
    .map(({ name }) => {
      const arquivo = join(pasta, name, "spec.md");
      const texto = existsSync(arquivo) ? lerTexto(arquivo) : null;
      const gerada = texto?.includes(MARCA) ?? false;
      const contexto = /^# Especificação: (.*?)\s*$/m.exec(texto ?? "")?.[1] ?? name.slice(4);
      const doCase = /, a partir de (.*)\.\s*$/m.exec(texto ?? "")?.[1] ?? null;
      return {
        pasta: `specs/${name}`,
        caminho: `specs/${name}/spec.md`,
        numero: Number(name.slice(0, 3)),
        nome: name.slice(4),
        texto,
        gerada,
        contexto,
        modulo: /^\*\*Módulo\*\*: `packages\/modules\/([a-z0-9-]+)`/m.exec(texto ?? "")?.[1] ?? null,
        arquivo: doCase,
        doExemplo: gerada && doCase === EXEMPLO,
        casos: gerada ? casosDaSpec(texto).map((caso, _, { length }) => ({ ...caso, regras: regrasDaSpec(texto), pasta: `specs/${name}`, contexto, naSpec: length })) : [],
      };
    });
}

/** Cada caso de uso de uma spec gerada, com a situação que está lá, certa ou errada: quem reclama da errada é o npm run criterios. */
function casosDaSpec(texto) {
  return [...texto.matchAll(/^### (UC(\d+)) · (.*?)\r?$([\s\S]*?)(?=^##|(?![\s\S]))/gm)].map(([, codigo, numero, nome, corpo]) => ({
    codigo,
    numero: Number(numero),
    nome,
    situacao: /^\*\*Situação\*\*: (.*?)\s*$/m.exec(corpo)?.[1] || "Especificada",
    criterios: criteriosDe(corpo),
    fluxos: fluxosDe(corpo),
    condicoes: condicoesDe(corpo),
    citacoes: citacoesDe(corpo),
  }));
}

/** O texto dos passos, sem a numeração: mudar a letra de um desvio não muda o que o código faz. */
function fluxosDe(texto) {
  const trecho = /^\*\*Fluxo principal\*\*([\s\S]*?)^\*\*Critérios de aceite\*\*/m.exec(texto)?.[1] ?? "";
  return trecho.split(/\r?\n/).map((linha) => linha.replace(/^\s*(- )?(\*\*)?[\d.]+[a-z]?[\d.]*\s/, "").trim()).filter(Boolean).join("\n");
}

/** As pré e as pós-condições, com o rótulo de cada bloco. */
function condicoesDe(texto) {
  return [...texto.matchAll(/^\*\*(Pré|Pós)-condições\*\*\r?\n\r?\n((?:- .*(?:\r?\n|$))+)/gm)].map(([, qual, itens]) => `${qual}\n${itens.replaceAll("\r", "").trim()}`).join("\n");
}

/** As regras que cada critério cita. */
function citacoesDe(texto) {
  return [...texto.matchAll(/^- \*\*\[(\d+\.\d+)\]\*\* (.*?)\r?$/gm)].map(([, id, frase]) => `${id} ${(REFERENCIA.exec(frase)?.[0].match(/RN-\d+/g) ?? []).join(" ")}`).join("\n");
}

/** O enunciado de cada regra, como a spec gerada o escreveu. */
function regrasDaSpec(texto) {
  return new Map([...(texto ?? "").matchAll(/^- `(RN-\d+)`(?: \([^()]*\))?: (.*?)\r?$/gm)].map(([, id, enunciado]) => [id, enunciado]));
}

/** Os casos de uso prontos para virar spec. Os que ainda não estão ficam de fora, com o motivo num aviso. */
function lerProjeto(raiz, arquivo, anterioresDoCaso, avisos) {
  const projeto = abrirProjeto(raiz, arquivo);
  const regras = regrasDoDocumento(projeto);
  const casos = [];
  let ficaram = 0;
  const numeros = new Set();
  const citadas = new Set();
  for (const useCase of projeto.useCases) {
    const numero = Number(/\d+/.exec(useCase.code || useCase.id || "")?.[0] ?? 0);
    const codigo = `UC${String(numero).padStart(2, "0")}`;
    if (numeros.has(numero)) throw new ErroDeUso(`${arquivo}: o ${codigo} aparece duas vezes. No IACASE, na lista de casos de uso, clique em "Número repetido: dar outro". Nada foi alterado.`);
    numeros.add(numero);
    const lido = lerCaso(useCase, numero, codigo);
    const anteriores = anterioresDoCaso(numero, lido.contexto);
    const [anterior] = anteriores;
    const caso = { ...lido, anterior, anteriores };
    for (const { regras: ids } of caso.criterios) for (const id of ids) citadas.add(id);
    const falta = oQueFalta(useCase, caso);
    if (falta && anterior) {
      // Tirá-lo da spec levaria junto a situação e a cobrança dos testes, por causa de um campo vazio.
      throw new ErroDeUso(`O ${codigo} (${caso.nome}) já está em ${anterior.pasta}, mas ${falta}\nCorrija no IACASE e rode de novo. Nada foi alterado.`);
    }
    if (falta) {
      ficaram += 1;
      avisos.push(`o ${codigo} (${caso.nome}) ficou de fora: ${falta}`);
      continue;
    }
    if (!caso.principal.some(({ acao }) => acao)) avisos.push(`no ${codigo} (${caso.nome}), o fluxo principal ainda não tem passos.`);
    const semOrigem = caso.criterios.filter((c) => c.origem === null).map(({ id }) => `[${id}]`);
    // Pelo fluxo, e não pelo código dele: num projeto antigo, dois fluxos podem ter o mesmo código.
    const cobertos = new Set(caso.criterios.map((c) => c.fluxo));
    // Enquanto um critério não diz o que verifica, ele pode ser o do fluxo que parece descoberto.
    if (semOrigem.length > 0) avisos.push(`no ${codigo} (${caso.nome}), diga no IACASE o que ${lista(semOrigem)} ${semOrigem.length > 1 ? "verificam" : "verifica"}.`);
    else for (const { id, titulo, codigo: doFluxo } of [{ id: "main" }, ...caso.alternativos]) {
      const fluxo = id === "main" ? "fluxo principal" : `fluxo ${doFluxo} (${titulo})`;
      if (!cobertos.has(id)) avisos.push(`no ${codigo} (${caso.nome}), o ${fluxo} ainda não tem critério.`);
    }
    casos.push(caso);
  }
  const semEnunciado = [...citadas].filter((id) => !regras.has(id)).sort();
  if (semEnunciado.length > 0) avisos.push(`${lista(semEnunciado)}: citada num critério, mas sem enunciado no Documento de Requisitos.`);
  // A regra que só serve a requisito com "Fica para depois" espera por ele
  const requisitosDa = (id) => requisitosDe(projeto).filter(({ businessRuleIds }) => regrasCitadas((businessRuleIds ?? []).join(", ")).includes(id));
  const espera = (id) => requisitosDa(id).length > 0 && requisitosDa(id).every(({ postponed }) => postponed === true);
  const semCriterio = [...regras.keys()].filter((id) => !citadas.has(id) && !espera(id)).sort();
  if (casos.length > 0 && semCriterio.length > 0) avisos.push(`${lista(semCriterio)}: está no Documento de Requisitos, mas nenhum critério cita.`);
  return { casos: casos.sort((a, b) => a.numero - b.numero), regras, naoFuncionais: naoFuncionaisDoDocumento(projeto), ficaram };
}

function oQueFalta(useCase, caso) {
  if (caso.contexto === "") return "falta dizer no IACASE a que contexto ele pertence.";
  if (caso.pos.some((linha) => /^\[\d+\.\d+\]/.test(linha))) return 'há critérios nas Pós-Condições. No IACASE, clique em "Trazer para os Critérios de Aceite".';
  if (caso.criterios.length === 0) return "ele ainda não tem critério de aceite no IACASE.";
  for (const { id, dado, quando, entao } of caso.criterios) {
    const partes = [["dado", dado], ["quando", quando], ["então", entao]].filter(([, valor]) => valor === "").map(([nome]) => `"${nome}"`);
    if (partes.length > 0) return `o critério [${id}] está incompleto no IACASE. Falta ${lista(partes)}.`;
  }
  return null;
}

function lerCaso(useCase, numero, codigo) {
  const alternativos = (useCase.alternativeFlows ?? []).map((f) => ({ id: f.id, codigo: limpo(f.code) || `${f.refStepNumber ?? 1}a`, titulo: limpo(f.title), passos: numerar(f.steps) }));
  const origemDe = (origin) => {
    if (origin === "main") return "fluxo principal";
    if (origin === "rule") return "regra ou limite";
    const fluxo = alternativos.find(({ id }) => id === origin);
    return fluxo ? `fluxo ${fluxo.codigo}` : null;
  };
  return {
    numero,
    codigo,
    nome: limpo(useCase.name),
    contexto: limpo(useCase.context),
    resumo: limpo(useCase.summary),
    ator: limpo(useCase.primaryActor) || limpo(useCase.actors?.[0]),
    outroAtor: limpo(useCase.secondaryActor),
    requisitos: useCase.linkedRequirementIds ?? [],
    pre: linhas(useCase.preConditions),
    pos: linhas(useCase.postConditions),
    principal: numerar(useCase.mainFlow),
    alternativos,
    criterios: (useCase.acceptanceCriteria ?? []).map((c) => ({
      id: `${numero}.${c.number}`,
      // As mesmas limpezas do IACASE: "Dado", "quando" e "então" são escritos por aqui, mesmo que a pessoa também os tenha digitado.
      dado: semPonto(c.given).replace(/^(dad[oa]\s+|dadas\s+|dados\s+(?=(os|dois|tr[êe]s|v[áa]rios|alguns|\d)\b))/i, ""),
      quando: semPonto(c.when).replace(/^quando\s+/i, ""),
      entao: semPonto(c.then).replace(/^ent[ãa]o\s*,?\s+/i, ""),
      regras: regrasCitadas(c.rules),
      fluxo: c.origin,
      origem: origemDe(c.origin),
    })),
  };
}

/** O que deixou de valer no código de um caso de uso pronto: um critério que mudou ou saiu, ou uma regra que ele cita e que hoje diz outra coisa. */
function oQueMudou(caso, regras) {
  const { anterior } = caso;
  const antes = new Map(anterior.criterios);
  const agora = criteriosDe(escreverCaso(caso, ""));
  const mudaram = agora.filter(([id, frase]) => antes.get(id) !== frase).map(([id]) => `[${id}]`);
  const sairam = anterior.criterios.filter(([id]) => !agora.some(([outro]) => outro === id)).map(([id]) => `[${id}]`);
  const motivos = [];
  if (mudaram.length > 0) motivos.push(`o critério mudou no IACASE. Confira o teste e o código de ${lista(mudaram)}.`);
  if (sairam.length > 0) motivos.push(`${lista(sairam)} ${sairam.length > 1 ? "saíram" : "saiu"} do IACASE. Tire o teste e o que o código fazia só por isso.`);
  for (const id of [...new Set(caso.criterios.flatMap((c) => c.regras))]) {
    const enunciado = regras.get(id)?.enunciado;
    if (!enunciado || !anterior.regras.has(id) || anterior.regras.get(id) === enunciado) continue;
    const citam = caso.criterios.filter((c) => c.regras.includes(id)).map((c) => `[${c.id}]`);
    motivos.push(`a ${id} mudou no IACASE. Confira o teste e o código de ${lista(citam)}.`);
  }
  return motivos;
}

function escreverSpec({ nome, modulo, arquivo, casos, regras, naoFuncionais }, situacoes) {
  const citadas = [...new Set(casos.flatMap((caso) => caso.criterios.flatMap((c) => c.regras)))].filter((id) => regras.has(id)).sort();
  const pesam = naoFuncionais
    .map((rnf) => ({ ...rnf, em: casos.filter((caso) => rnf.requisitos.some((id) => caso.requisitos.includes(id))).map(({ codigo }) => codigo) }))
    .filter(({ paraTodos, em }) => paraTodos || em.length > 0);
  return `# Especificação: ${nome}

${MARCA}, a partir de ${arquivo}.
     Não edite: mude o caso de uso no VargasCode IACASE e rode o comando de novo.
     Só a linha Situação muda aqui: Especificada enquanto falta código; Implementada quando todo critério tem teste. -->

**Módulo**: \`${MODULOS}/${modulo}\`

## Casos de uso

${casos.map((caso) => escreverCaso(caso, situacoes.get(caso.numero) ?? "Especificada")).join("\n\n")}
${secao("Regras de negócio", citadas.map((id) => escreverRegra(id, regras.get(id))))}${secao("Requisitos não funcionais", pesam.map(escreverNaoFuncional))}`;
}

const secao = (titulo, itens) => (itens.length > 0 ? `\n## ${titulo}\n\n${itens.join("\n")}\n` : "");
const entreParenteses = (texto) => (texto ? ` (${texto})` : "");
const escreverRegra = (id, { enunciado, tipo }) => `- \`${id}\`${entreParenteses(tipo)}: ${enunciado}`;
const escreverNaoFuncional = ({ id, categoria, texto, medida, paraTodos, em }) =>
  `- \`${id}\`${entreParenteses([categoria, paraTodos ? "vale para o sistema todo" : `pesa no ${lista(em)}`].filter(Boolean).join("; "))}: ${texto}.${medida ? ` Como se confere: ${medida}.` : ""}`;

function escreverCaso(caso, situacao) {
  const cabecalho = [
    `**Situação**: ${situacao}`,
    caso.ator && `**Ator**: ${caso.ator}${caso.outroAtor ? ` (secundário: ${caso.outroAtor})` : ""}`,
    caso.requisitos.length > 0 && `**Requisitos**: ${caso.requisitos.join(", ")}`,
  ].filter(Boolean);
  const blocos = [
    `### ${caso.codigo} · ${caso.nome}`,
    // Dois espaços no fim: uma linha por campo também na página do GitHub.
    cabecalho.join("  \n"),
    // Com o rótulo, nenhum texto do IACASE abre uma linha: um "#" ali viraria título, e três crases, bloco de código.
    caso.resumo && `**Resumo**: ${caso.resumo}`,
    caso.pre.length > 0 && `**Pré-condições**\n\n${caso.pre.map((linha) => `- ${linha}`).join("\n")}`,
    caso.pos.length > 0 && `**Pós-condições**\n\n${caso.pos.map((linha) => `- ${linha}`).join("\n")}`,
    caso.principal.length > 0 &&
      `**Fluxo principal**\n\n${caso.principal.map(({ nivel, rotulo, acao }) => (nivel === 0 ? `${rotulo}. ${acao}` : `${"   ".repeat(nivel)}- ${rotulo}. ${acao}`)).join("\n")}`,
    caso.alternativos.length > 0 &&
      `**Fluxos alternativos**\n\n${caso.alternativos.map((f) => [`- **${f.codigo}. ${f.titulo}**`, ...f.passos.map((p) => `${"  ".repeat(p.nivel + 1)}- ${f.codigo}.${p.rotulo}. ${p.acao}`)].join("\n")).join("\n")}`,
    `**Critérios de aceite**\n\n${caso.criterios.map(escreverCriterio).join("\n")}`,
  ];
  return blocos.filter(Boolean).join("\n\n");
}

function escreverCriterio({ id, dado, quando, entao, regras, origem }) {
  const referencia = [regras.map((regra) => `\`${regra}\``).join(", "), origem].filter(Boolean).join("; ");
  return `- **[${id}]** **${comConcordancia(dado)}** ${dado}, **quando** ${quando}, **então** ${entao}${referencia ? ` (${referencia})` : ""}.`;
}

/** "Dado um aluno", "Dada uma obra", "Dados dois alunos". */
function comConcordancia(dado) {
  const primeira = /^\S+/.exec(dado)?.[0].toLowerCase() ?? "";
  if (["uma", "a", "nenhuma"].includes(primeira)) return "Dada";
  if (["duas", "as", "várias", "algumas"].includes(primeira)) return "Dadas";
  return ["dois", "os", "três", "vários", "alguns"].includes(primeira) ? "Dados" : "Dado";
}

/** A numeração do IACASE: o recuo vira subpasso (5, 5.1, 5.2, 6). */
function numerar(passos) {
  const contagem = [];
  return (passos ?? []).map(({ action, level }) => {
    const nivel = Math.min(level ?? 0, contagem.length);
    contagem.length = Math.min(contagem.length, nivel + 1);
    contagem[nivel] = (contagem[nivel] ?? 0) + 1;
    return { nivel, rotulo: contagem.join("."), acao: limpo(action) };
  });
}

/** A frase de cada critério, sem a regra citada nem o fluxo: trocar a letra do desvio não muda o que o teste prova. */
function criteriosDe(texto) {
  return [...texto.matchAll(/^- \*\*\[(\d+\.\d+)\]\*\* (.*?)\r?$/gm)].map(([, id, frase]) => [id, frase.replace(REFERENCIA, ".")]);
}

const linhas = (valores) => (valores ?? []).map(limpo).filter(Boolean);
const numeroDa = (pasta) => pasta.slice(6, 9);
