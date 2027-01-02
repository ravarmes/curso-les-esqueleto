// npm run novo:fatia -- <modulo>/<caso-de-uso> [UCnn] [--sem-rota]: cria a fatia de um caso de uso com um teste vermelho.
// O método e a rota vêm do contrato, e os critérios, da spec. A regra, os papéis e o que cada teste confere são seus (atividade 12).
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { inserirAntes, inserirAntesDoMarcador, quebraDe } from "./lib/marcadores.mjs";
import { formas, validarNome } from "./lib/nomes.mjs";
import { acharOperacao, encobre, lerContrato, porQueNaoAchou } from "./lib/openapi.mjs";
import { comando, ErroDeUso, mostrarMudancas, Mudancas, RAIZ, temOpcao } from "./lib/projeto.mjs";
import { casosDeUso } from "./lib/specs.mjs";

const USO = `Use: npm run novo:fatia -- <modulo>/<caso-de-uso>
Exemplo: npm run novo:fatia -- circulacao/inserir-emprestimo
Se a fatia não tem o nome do caso de uso, diga o número dele: npm run novo:fatia -- circulacao/novo-emprestimo UC01
Sem rota, para a fatia que reage a um evento de outro módulo: npm run novo:fatia -- <modulo>/<caso-de-uso> --sem-rota`;

await comando(async (args) => {
  const semRota = temOpcao(args, "sem-rota");
  const numero = args.find((arg) => /^UC\d+$/i.test(arg)) ?? null;
  const alvos = args.filter((arg) => arg !== "--sem-rota" && arg !== numero);
  const partes = alvos[0]?.split("/") ?? [];
  if (alvos.length !== 1 || partes.length !== 2) throw new ErroDeUso(USO);

  const [modulo, fatia] = conferirNomes(partes, semRota);
  const pasta = `packages/modules/${modulo.kebab}/fatias/${fatia.kebab}`;
  if (existsSync(join(RAIZ, pasta))) throw new ErroDeUso(`A fatia já existe em ${pasta}. Nada foi alterado.`);

  const mudancas = new Mudancas();
  const caso = acharCasoDeUso(modulo, fatia, numero, semRota);
  let publica = null;
  let avisos = [];
  if (semRota) {
    mudancas.criar(`${pasta}/handler.ts`, handlerSemRota(modulo, fatia));
    mudancas.criar(`${pasta}/${fatia.kebab}.test.ts`, testeSemRota(modulo, fatia, caso));
  } else {
    const operacao = acharOperacao(await lerContrato(), fatia.camel);
    if (!operacao) throw new ErroDeUso(`${porQueNaoAchou(fatia.camel, modulo.kebab)}\nNada foi alterado.`);
    if (operacao.publica) publica = `{ metodo: "${operacao.metodo.toUpperCase()}", caminho: "${rotaDoHono(operacao)}" }`;
    const entrada = descreverEntrada(operacao, fatia);
    avisos = avisosDosParametros(operacao, modulo);
    mudancas.criar(`${pasta}/handler.ts`, handler(modulo, fatia, operacao, entrada));
    mudancas.criar(`${pasta}/endpoint.ts`, endpoint(fatia, operacao, entrada));
    mudancas.criar(`${pasta}/${fatia.kebab}.test.ts`, teste(fatia, operacao, caso));
    mudancas.editar(`packages/contract/src/${modulo.kebab}.ts`, (texto) => completarContrato(texto, entrada));
    ligarNoModulo(mudancas, modulo, fatia, operacao);
    console.log(`Contrato: ${fatia.camel} é ${operacao.metodo.toUpperCase()} ${operacao.caminho}\n`);
  }
  mostrarMudancas(mudancas.gravar());

  const passos = [`O teste nasceu vermelho. Rode: npm test -- ${fatia.kebab}`, ...avisos];
  passos.push(
    `O teste traz os critérios do ${caso.codigo} · ${caso.nome}, da spec ${caso.spec}. Complete o primeiro e faça-o passar; depois troque o próximo test.todo por test (atividade 12).`,
  );
  passos.push(
    semRota
      ? `Chame o caso de uso pela fachada em packages/modules/${modulo.kebab}/publico/index.ts: é por ela que o outro módulo avisa.`
      : publica
        ? `O contrato diz que a rota é pública: acrescente ${publica} em apps/api-node/src/rotas-publicas.ts e tire o allowedRoles do handler.ts.`
        : "Diga em allowedRoles, no handler.ts, quem pode usar: vazio recusa todo mundo.",
  );
  console.log(`\n${passos.map((passo, i) => `  ${i + 1}. ${passo}`).join("\n")}`);
});

function conferirNomes([modulo, fatia], semRota) {
  const conferidos = { modulo: validarNome(modulo), fatia: validarNome(fatia) };
  if (!conferidos.modulo.ok || !conferidos.fatia.ok) {
    const motivos = Object.entries(conferidos)
      .filter(([, conferido]) => !conferido.ok)
      .map(([qual, conferido]) => `"${qual === "modulo" ? modulo : fatia}" não serve como nome: ${conferido.motivo}.`);
    const sugestoes = Object.values(conferidos).map((c) => (c.ok ? c.nome : c.sugestao));
    const dica = sugestoes.every(Boolean) ? `\nTente: npm run novo:fatia -- ${sugestoes.join("/")}${semRota ? " --sem-rota" : ""}` : "";
    const curto = conferidos.modulo.ok && fatia.length > 40 ? `\nBasta um nome curto, com o número do caso de uso depois: npm run novo:fatia -- ${modulo}/<nome-curto> UC01` : "";
    throw new ErroDeUso(motivos.join("\n") + (dica || curto));
  }
  if (!existsSync(join(RAIZ, "packages/modules", modulo, "module.ts"))) {
    const existentes = readdirSync(join(RAIZ, "packages/modules"), { withFileTypes: true }).filter((e) => e.isDirectory());
    throw new ErroDeUso(
      `O módulo ${modulo} não existe. Os que existem: ${existentes.map((e) => e.name).join(", ") || "nenhum"}.\n` +
        `Para criar: npm run novo:modulo -- ${modulo}`,
    );
  }
  return [formas(modulo), formas(fatia)];
}

/** O caso de uso da fatia: o do número pedido ou, sem número, o que tem o nome dela. É da spec dele que saem os critérios do teste. */
function acharCasoDeUso(modulo, fatia, numero, semRota) {
  // O UC01 do exemplo não é o seu UC01.
  const casos = casosDeUso().filter((caso) => !caso.doExemplo || caso.modulo === modulo.kebab);
  if (casos.length === 0) throw new ErroDeUso("Ainda não há spec do seu projeto, e é dela que saem os critérios do teste. Rode npm run specs (atividade 11). Nada foi alterado.");
  const doModulo = casos.filter((caso) => caso.modulo === modulo.kebab);
  const candidatos = doModulo.length > 0 ? doModulo : casos;
  const achado = numero
    ? [...doModulo, ...casos].find(({ codigo }) => Number(codigo.slice(2)) === Number(numero.slice(2)))
    : candidatos.find((caso) => caso.fatia === fatia.kebab);
  if (achado) return achado;

  const motivo = numero
    ? `Nenhuma spec tem o ${numero.toUpperCase()}.`
    : doModulo.length > 0
      ? `Nenhum caso de uso do módulo ${modulo.kebab} se chama "${fatia.kebab}".`
      : `Nenhuma spec é do módulo ${modulo.kebab}. Se falta gerar, rode npm run specs (atividade 11).`;
  const chamada = `npm run novo:fatia -- ${modulo.kebab}/${fatia.kebab} ${candidatos[0].codigo}${semRota ? " --sem-rota" : ""}`;
  throw new ErroDeUso(
    `${motivo}\n${!numero && doModulo.length === 0 ? "Se ela já existe, com outro nome, diga" : "Diga"} de qual caso de uso é a fatia, com o número dele:\n` +
      `${candidatos.map(({ codigo, nome, contexto }) => `  ${codigo}  ${nome} (${contexto})`).join("\n")}\nExemplo: ${chamada}\nNada foi alterado.`,
  );
}

/** Os testes que nascem com a fatia: o primeiro critério, vermelho, e os outros à espera, com a frase da spec. */
function criteriosNoTeste(caso, corpo) {
  const [primeiro, ...outros] = caso.criterios.map(({ id, frase }) => JSON.stringify(`[${id}] ${frase}`));
  return `  // Um critério de cada vez, na ordem: troque test.todo por test, escreva o que ele confere e veja-o falhar antes do código.
  // O critério que outra fatia prova sai daqui.
  test(${primeiro}, async () => {
${corpo}
    // Falta conferir o resto da frase: o que ficou gravado, o que a pessoa vê e o que a auditoria registrou.
  });
${outros.map((nome) => `\n  test.todo(${nome});`).join("")}`.trimEnd();
}

/** O que o gerador não soube tirar do contrato, para o aluno completar. */
function avisosDosParametros({ parametros }, modulo) {
  return parametros.flatMap(({ nome, onde, obrigatorio, exemplo, semTraducao }) => [
    ...(semTraducao.length > 0 ? [`O contrato limita ${nome} com ${semTraducao.join(" e ")}: escreva esse limite em packages/contract/src/${modulo.kebab}.ts.`] : []),
    ...(exemplo === null && (onde === "path" || obrigatorio) ? [`No endereço do teste, troque TROQUE-${nome} por um valor que o contrato aceite.`] : []),
  ]);
}

/** Os esquemas Zod da entrada: corpo, parâmetros da rota e parâmetros da consulta. */
function descreverEntrada({ temCorpo, parametros }, fatia) {
  const daRota = parametros.filter((p) => p.onde === "path");
  const daConsulta = parametros.filter((p) => p.onde === "query");
  const esquemas = [];
  if (daRota.length > 0) {
    esquemas.push({ nome: `${fatia.pascal}Params`, leitura: "c.req.param()", campos: daRota.map((p) => [p.nome, p.zod]) });
  }
  if (daConsulta.length > 0) {
    const conhecidos = { limit: "LimitQuerySchema", cursor: "CursorQuerySchema" };
    const campo = (p) => conhecidos[p.nome] ?? p.zod;
    esquemas.push({ nome: `${fatia.pascal}Query`, leitura: "c.req.query()", campos: daConsulta.map((p) => [p.nome, campo(p)]) });
  }
  if (temCorpo) esquemas.push({ nome: `${fatia.pascal}Request`, leitura: "await readJsonBody(c)", campos: null });
  return esquemas;
}

/** Acrescenta ao contrato em Zod os esquemas que faltam. O corpo nasce vazio, e recusa qualquer campo. */
function completarContrato(texto, entrada) {
  const quebra = quebraDe(texto);
  const temEsquema = ({ nome }) => new RegExp(`\\b${nome}Schema\\b`).test(texto);
  const faltam = entrada.filter((e) => !temEsquema(e));
  // O esquema escrito à mão, na atividade 11, às vezes vem sem o tipo que o handler importa.
  const semTipo = entrada.filter((e) => temEsquema(e) && !new RegExp(`\\b(type|interface) ${e.nome}\\b`).test(texto));
  if (faltam.length === 0 && semTipo.length === 0) return texto;

  const blocos = faltam.map(({ nome, campos }) => {
    const corpo =
      campos === null
        ? "z\n  .object({\n    // Repita aqui os campos e os limites que o OpenAPI declara. Enquanto estiver vazio, todo campo é recusado.\n  })\n  .strict()"
        : campos.length === 1
          ? `z.object({ ${campos[0].join(": ")} }).strict()`
          : `z\n  .object({\n${campos.map((campo) => `    ${campo.join(": ")},\n`).join("")}  })\n  .strict()`;
    return `export const ${nome}Schema = ${corpo};\nexport type ${nome} = z.infer<typeof ${nome}Schema>;`;
  });
  blocos.unshift(...semTipo.map(({ nome }) => `export type ${nome} = z.infer<typeof ${nome}Schema>;`));
  const usados = ["CursorQuerySchema", "DateOnlySchema", "IdSchema", "LimitQuerySchema", "TimestampSchema"].filter((nome) => blocos.some((b) => b.includes(nome)));
  let novo = texto.replaceAll("\r\n", "\n").replace(/^export \{\};\n?/m, "");
  novo = garantirImportacao(novo, ["z"], "zod");
  if (usados.length > 0) novo = garantirImportacao(novo, usados, "./comum.ts");
  return `${novo.trimEnd()}\n\n${blocos.join("\n\n")}\n`.replaceAll("\n", quebra);
}

function garantirImportacao(texto, nomes, de) {
  const existente = new RegExp(`^import \\{([^}]*)\\} from "${de.replace(".", "\\.")}";$`, "m").exec(texto);
  if (existente) {
    const todos = new Set([...existente[1].split(",").map((n) => n.trim()).filter(Boolean), ...nomes]);
    return texto.replace(existente[0], `import { ${[...todos].sort().join(", ")} } from "${de}";`);
  }
  const linha = `import { ${nomes.join(", ")} } from "${de}";\n`;
  // Depois das importações que já existem ou, sem nenhuma, do comentário que abre o arquivo.
  const comeco = (/^(?:.*\n)*?import [^\n]*;\n(?:import [^\n]*;\n)*/.exec(texto) ?? /^(?:\/\/[^\n]*\n)*/.exec(texto))[0];
  return comeco + linha + texto.slice(comeco.length);
}

function ligarNoModulo(mudancas, modulo, fatia, operacao) {
  const arquivo = `packages/modules/${modulo.kebab}/module.ts`;
  mudancas.editar(arquivo, (texto) =>
    inserirAntesDoMarcador(
      texto,
      "[novo:fatia] importações",
      [
        `import { registrar${fatia.pascal}Endpoint } from "./fatias/${fatia.kebab}/endpoint.ts";`,
        `import { criar${fatia.pascal}Handler } from "./fatias/${fatia.kebab}/handler.ts";`,
      ],
      arquivo,
    ),
  );
  const registro = [`registrar${fatia.pascal}Endpoint(app, mediator, criar${fatia.pascal}Handler());`];
  const vizinhas = fatiasQueEncobrem(modulo, operacao);
  mudancas.editar(arquivo, (texto) =>
    // O Hono atende pela primeira rota registrada que serve: `/vendas/relatorio` vem antes de `/vendas/:vendaId`.
    inserirAntes(texto, (linha) => vizinhas.some((v) => linha.trimStart().startsWith(`registrar${v}Endpoint(`)), registro, () =>
      inserirAntesDoMarcador(texto, "[novo:fatia] registros", registro, arquivo),
    ),
  );
}

/** As fatias do módulo cuja rota, com parâmetro, atenderia também os pedidos da rota nova. */
function fatiasQueEncobrem(modulo, operacao) {
  const pasta = join(RAIZ, `packages/modules/${modulo.kebab}/fatias`);
  if (!existsSync(pasta)) return [];
  const nova = { metodo: operacao.metodo, caminho: rotaDoHono(operacao) };
  return readdirSync(pasta)
    .filter((nome) => existsSync(join(pasta, nome, "endpoint.ts")))
    .filter((nome) => {
      const rotas = readFileSync(join(pasta, nome, "endpoint.ts"), "utf8").matchAll(/\bapp\s*\.(get|post|put|patch|delete)\(\s*["'`]([^"'`]+)["'`]/g);
      return [...rotas].some(([, metodo, caminho]) => encobre({ metodo, caminho }, nova));
    })
    .map((nome) => formas(nome).pascal);
}

function rotaDoHono({ caminho }) {
  return caminho.replace(/\{(\w+)\}/g, ":$1");
}

function tipoDaEntrada(entrada) {
  return entrada.length === 0 ? "Record<string, never>" : entrada.map(({ nome }) => nome).join(" & ");
}

function handler(modulo, fatia, { metodo, temResposta }, entrada) {
  const leitura = metodo === "get";
  const mensagem = `${fatia.pascal}${leitura ? "Query" : "Command"}`;
  // Uma consulta com parâmetros já tem o esquema com esse nome no contrato.
  const doContrato = entrada.map(({ nome }) => nome);
  const jaExiste = doContrato.includes(mensagem);
  const tipo = jaExiste && doContrato.length > 1 ? `${fatia.pascal}Input` : mensagem;
  const importa = doContrato.length > 0 ? `import type { ${[...doContrato].sort().join(", ")} } from "@projeto/contract";\n` : "";
  const declara = tipo === mensagem && jaExiste ? "" : `export type ${tipo} = ${tipoDaEntrada(entrada)};\n\n`;
  const resultado = temResposta
    ? `/** O que a API devolve. Troque pelo tipo do contrato. */\nexport type ${fatia.pascal}Result = Record<string, unknown>;`
    : `export type ${fatia.pascal}Result = void;`;
  return `// Caso de uso ${modulo.kebab}.${fatia.kebab}.
${importa}import type { UseCase } from "@projeto/core";
import { ${modulo.constante}_SCOPE } from "../compartilhado.ts";

${declara}${resultado}

export function criar${fatia.pascal}Handler(): UseCase<${tipo}, ${fatia.pascal}Result> {
  return {
    name: "${modulo.kebab}.${fatia.kebab}",
    scope: ${modulo.constante}_SCOPE,
${leitura ? "    readOnly: true,\n" : ""}    // Quem pode usar: os atores do caso de uso. Vazio recusa todo mundo.
    // Vai perguntar algo a outro módulo ou sistema, no \`prepare\`? O tipo da resposta é o terceiro de UseCase, aqui e no endpoint.ts.
    allowedRoles: [],
    handle: async () => {
      throw new Error("A fatia ${fatia.kebab} ainda não foi implementada.");
    },
  };
}
`;
}

function endpoint(fatia, { metodo, caminho, status, temResposta }, entrada) {
  const variavel = { Params: "params", Query: "query", Request: "body" };
  const leituras = entrada.map(({ nome, leitura }) => {
    const nomeDaVariavel = variavel[nome.slice(fatia.pascal.length)];
    return { nomeDaVariavel, linha: `    const ${nomeDaVariavel} = parseInput(${nome}Schema, ${leitura});` };
  });
  const tiposDoContrato = entrada.map(({ nome }) => nome);
  const mensagem = `${fatia.pascal}${metodo === "get" ? "Query" : "Command"}`;
  const tipo = tiposDoContrato.includes(mensagem) && tiposDoContrato.length > 1 ? `${fatia.pascal}Input` : mensagem;
  const tipoNoContrato = tiposDoContrato.includes(tipo);
  const enviado =
    leituras.length === 0 ? "{}" : leituras.length === 1 ? leituras[0].nomeDaVariavel : `{ ${leituras.map((l) => `...${l.nomeDaVariavel}`).join(", ")} }`;
  const doNucleo = [
    "type ApiRouter", "type Mediator", ...(entrada.length > 0 ? ["parseInput"] : []), "principalOf",
    ...(entrada.some((e) => e.leitura.includes("readJsonBody")) ? ["readJsonBody"] : []), "type UseCase",
  ];
  const doContrato = [...entrada.map(({ nome }) => `${nome}Schema`), ...(tipoNoContrato ? [`type ${tipo}`] : [])];
  const resposta = temResposta
    ? `    return c.json(result${status === 200 ? "" : `, ${status}`});`
    : `    return c.body(null, ${status});`;
  return `// ${metodo.toUpperCase()} ${caminho} (operationId ${fatia.camel}).
${doContrato.length > 0 ? `import { ${doContrato.join(", ")} } from "@projeto/contract";\n` : ""}import { ${doNucleo.join(", ")} } from "@projeto/core";
import type { ${[...(tipoNoContrato ? [] : [tipo]), `${fatia.pascal}Result`].join(", ")} } from "./handler.ts";

export function registrar${fatia.pascal}Endpoint(
  app: ApiRouter,
  mediator: Mediator,
  handler: UseCase<${tipo}, ${fatia.pascal}Result>,
): void {
  app.${metodo}("${rotaDoHono({ caminho })}", async (c) => {
${leituras.map((l) => `${l.linha}\n`).join("")}    ${temResposta ? "const result = " : ""}await mediator.send(handler, ${enviado}, { principal: principalOf(c), requestId: c.get("requestId") });
${resposta}
  });
}
`;
}

function teste(fatia, { metodo, caminho, status, temCorpo, parametros }, caso) {
  const valor = ({ nome, exemplo }) => encodeURIComponent(exemplo ?? `TROQUE-${nome}`);
  const consulta = parametros.filter((p) => p.onde === "query" && p.obrigatorio).map((p) => `${p.nome}=${valor(p)}`);
  const rota =
    caminho.replace(/\{(\w+)\}/g, (_, nome) => valor(parametros.find((p) => p.onde === "path" && p.nome === nome) ?? { nome })) +
    (consulta.length > 0 ? `?${consulta.join("&")}` : "");
  const pedido =
    metodo === "get" ? "" : `, { method: "${metodo.toUpperCase()}"${temCorpo ? ", body: JSON.stringify({})" : ""} }`;
  return `import type { Principal } from "@projeto/contract";
import { aPrincipal, createTestApi } from "@projeto/core/testing";
import { describe, expect, test } from "vitest";
import { registrar${fatia.pascal}Endpoint } from "./endpoint.ts";
import { criar${fatia.pascal}Handler } from "./handler.ts";

/**
 * A fatia inteira, da rota ao repositório, sem banco. Quando houver repositório, passe aqui o de memória.
 * \`montar(null)\` é quem não entrou; \`montar(aPrincipal({ role: "…" }))\`, quem entrou com outro papel.
 */
function montar(principal: Principal | null = aPrincipal()) {
  const { app, mediator, audit } = createTestApi(principal);
  registrar${fatia.pascal}Endpoint(app, mediator, criar${fatia.pascal}Handler());
  return { app, audit };
}

describe("spec ${caso.spec} · ${fatia.kebab} (${caso.codigo})", () => {
${criteriosNoTeste(
  caso,
  `    const { app } = montar();
    const res = await app.request("${rota}"${pedido});
    // Deu 403? Falta dizer quem pode usar, em allowedRoles, no handler.ts.
    expect(res.status).toBe(${status});`,
)}
});
`;
}

function handlerSemRota(modulo, fatia) {
  return `// Caso de uso ${modulo.kebab}.${fatia.kebab}. Sem rota: roda pela fachada do módulo, quando outro módulo avisa.
import type { UseCase } from "@projeto/core";
import { ${modulo.constante}_SCOPE } from "../compartilhado.ts";

/** O evento que o outro módulo entrega. Declare os campos em packages/contract e confira-os no \`prepare\`. */
export type ${fatia.pascal}Command = Record<string, unknown>;

export function criar${fatia.pascal}Handler(): UseCase<${fatia.pascal}Command, void> {
  return {
    name: "${modulo.kebab}.${fatia.kebab}",
    scope: ${modulo.constante}_SCOPE,
    // Sem allowedRoles: quem chama é o próprio sistema. O mesmo aviso pode chegar duas vezes, e o segundo não muda nada.
    // Se a fatia só guarda uma cópia do que chegou, não precisa de emit: quem avisou já deixou o registro na auditoria.
    handle: async () => {
      throw new Error("A fatia ${fatia.kebab} ainda não foi implementada.");
    },
  };
}
`;
}

function testeSemRota(modulo, fatia, caso) {
  return `import { createInMemoryMediator } from "@projeto/core/testing";
import { describe, expect, test } from "vitest";
import { criar${fatia.pascal}Handler } from "./handler.ts";

describe("spec ${caso.spec} · ${fatia.kebab} (${caso.codigo})", () => {
${criteriosNoTeste(
  caso,
  `    const { mediator } = createInMemoryMediator();
    const envio = mediator.send(criar${fatia.pascal}Handler(), {});
    await expect(envio).resolves.toBeUndefined();`,
)}
});
`;
}
