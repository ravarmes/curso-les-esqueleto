// npm run atividade: em que ponto está cada atividade, o que impede de começar e a próxima frase.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, test } from "vitest";
import { arquivoDoCase, escreverTodas, escreverUma, lerPedido } from "./atividade.mjs";
import { atividadeDaFatia, lerAtividades, lerTarefas, prepararAtividade } from "./lib/atividades.mjs";
import { EXEMPLO } from "./lib/case.mjs";
import { gerarSpecs } from "./lib/specs.mjs";

const JSON_DO_CASE = "docs/case/BIB-Projeto.json";
const pastas = [];
afterEach(() => {
  for (const pasta of pastas.splice(0)) rmSync(pasta, { recursive: true, force: true });
});

function raizCom(arquivos) {
  const raiz = mkdtempSync(join(tmpdir(), "atividade-"));
  pastas.push(raiz);
  for (const pasta of ["docs/case", "docs/adr", "specs", "packages/modules"]) mkdirSync(join(raiz, pasta), { recursive: true });
  for (const [caminho, conteudo] of Object.entries(arquivos)) escrever(raiz, caminho, conteudo);
  return raiz;
}
function escrever(raiz, caminho, conteudo) {
  mkdirSync(dirname(join(raiz, caminho)), { recursive: true });
  writeFileSync(join(raiz, caminho), typeof conteudo === "string" ? conteudo : JSON.stringify(conteudo, null, 2));
}

const caso = (numero, name, extra = {}) => ({
  id: `DCU0${numero}`, code: `UC0${numero}`, name, primaryActor: "Bibliotecária", context: "Circulação", linkedRequirementIds: [`RF0${numero}`],
  mainFlow: [{ stepNumber: 1, action: "O sistema grava." }], alternativeFlows: [],
  acceptanceCriteria: [{ number: 1, origin: "main", given: "um aluno", when: "pede", then: "grava", rules: "RN-01" }],
  ...extra,
});

/** Um projeto com as atividades 01 a 08 prontas. */
const pronto = () => ({
  id: "p1", acronym: "BIB", name: "Biblioteca",
  systemDescription: { text: "A biblioteca empresta livros.", questions: [{ id: "q", question: "E o professor?" }] },
  requirementsDoc: {
    generalVision: "Emprestar exemplares.",
    functionalCategories: [{
      id: "k", name: "Processos", conceptFields: { Empréstimo: [{ id: "f", name: "Aluno", type: "text" }], Exemplar: [{ id: "g", name: "Código", type: "text" }] },
      requirements: [
        { id: "RF01", name: "Incluir Empréstimo", actor: "Bibliotecária", subConcept: "Empréstimo" },
        { id: "RF02", name: "Incluir Exemplar", actor: "Bibliotecária", subConcept: "Exemplar" },
      ],
    }],
    businessRules: [{ id: "RN-01", statement: "No máximo 3.", source: "A confirmar: são três?" }],
    supplementaryRequirements: [{ id: "RNF01", name: "Fila", description: "Rápido.", measure: "1 segundo", appliesToAll: true }],
  },
  domainConcepts: [
    { id: "c1", name: "Empréstimo", category: "Processo", context: "Circulação" },
    { id: "c2", name: "Exemplar", category: "Cadastro", context: "Circulação" },
  ],
  conceptualModel: {
    nodes: [{ id: "n1", type: "uml_class", label: "Emprestimo" }, { id: "n2", type: "uml_class", label: "Exemplar" }],
    edges: [{ id: "e", sourceNodeId: "n1", targetNodeId: "n2" }],
  },
  domainModel: { contexts: [{ id: "x", name: "Circulação" }], relations: [], glossary: [{ id: "g", term: "Exemplar" }] },
  resources: [{ id: "r", name: "Ana" }],
  scheduleTasks: [
    { id: "t2", name: "Incluir Exemplar", linkedRequirementIds: ["RF02"], assignedResourceIds: ["r"], startDate: "2027-03-01" },
    { id: "t1", name: "Incluir Empréstimo", linkedRequirementIds: ["RF01"], assignedResourceIds: ["r"], startDate: "2027-03-08" },
  ],
  useCases: [caso(1, "Incluir Empréstimo"), caso(2, "Incluir Exemplar")],
  classDiagram: { nodes: [{ id: "m1", type: "uml_class", label: "Exemplar", context: "Circulação", category: "aggregate root" }], edges: [] },
});
const mudar = (projeto, mudanca) => (mudanca(projeto), projeto);
const ADR = "# ADR-0005: Um aviso por evento\n\n- **Status**: Aceita\n";
/** Do projeto pronto até a atividade 10. */
const ateOBanco = () => ({
  [JSON_DO_CASE]: mudar(pronto(), (p) => (p.databaseModel = { tables: [{ schema: "circulacao", name: "exemplares", columns: [] }] })),
  "docs/adr/0004-schema.md": ADR, "docs/adr/0005-aviso.md": ADR, "packages/modules/circulacao/module.ts": "",
});
const estados = (raiz) => Object.fromEntries([...lerAtividades(raiz).situacoes].map(([numero, { estado }]) => [numero, estado]));

describe("a situação de cada atividade", () => {
  test("sem projeto, nada começou, e a primeira frase é a da 01", () => {
    const lidas = lerAtividades(raizCom({}));
    expect(lidas).toMatchObject({ projeto: null, agora: { atividade: "01", frase: "Confira a atividade 01" } });
    expect(new Set([...lidas.situacoes.values()].map(({ estado }) => estado))).toEqual(new Set(["vazia"]));
    expect(escreverTodas(lidas)).toContain("Ainda não há projeto seu em docs/case/");
    // As quinze, desde o primeiro dia: as de cada caso de uso aparecem numa linha só
    expect(escreverTodas(lidas)).toMatch(/ 10 {2}.*\n\[ \] 11 a 14 {2}.*uma vez para cada caso de uso da 07\n.* 15 {2}Implantar/);
  });

  test("com tudo no IACASE, de 01 a 08 estão prontas, e a próxima é a do agente", () => {
    const lidas = lerAtividades(raizCom({ [JSON_DO_CASE]: pronto() }));
    expect([...lidas.situacoes].filter(([, { estado }]) => estado === "pronta").map(([numero]) => numero)).toEqual(["01", "02", "03", "04", "05", "06", "07", "08"]);
    expect(lidas.situacoes.get("01").feito).toBe("1 pergunta à espera do cliente");
    expect(lidas.situacoes.get("04").feito).toBe("1 regra, 1 requisito não funcional, 1 a confirmar com o cliente");
    expect(lidas.agora).toMatchObject({ atividade: "09", frase: "Elabore a atividade 09" });
  });

  test.each([
    ["01", (p) => (p.requirementsDoc.generalVision = ""), "a frase que diz para que o sistema serve"],
    ["02", (p) => p.conceptualModel.nodes.pop(), "1 conceito fora do desenho: Exemplar"],
    ["02", (p) => (p.conceptualModel.edges = []), "1 processo sem ligação: Empréstimo"],
    ["03", (p) => p.requirementsDoc.functionalCategories[0].requirements.pop(), "1 conceito sem requisito: Exemplar"],
    ["03", (p) => delete p.requirementsDoc.functionalCategories[0].conceptFields.Exemplar, "1 conceito sem campos: Exemplar"],
    ["03", (p) => (p.requirementsDoc.functionalCategories[0].requirements[1].actor = ""), "1 requisito sem ator: RF02"],
    ["04", (p) => delete p.requirementsDoc.supplementaryRequirements[0].measure, "1 requisito não funcional sem medida: RNF01"],
    ["05", (p) => delete p.domainConcepts[1].context, "1 conceito sem contexto: Exemplar"],
    ["05", (p) => p.domainModel.contexts.push({ id: "y", name: "Acervo" }), "as ligações entre os contextos"],
    ["06", (p) => p.scheduleTasks.pop(), "1 requisito sem tarefa: RF01"],
    ["06", (p) => (p.scheduleTasks[0].assignedResourceIds = []), "1 tarefa sem ninguém: Incluir Exemplar"],
    ["07", (p) => p.useCases.pop(), "Circulação, 1 requisito sem caso de uso: RF02 Incluir Exemplar"],
    ["07", (p) => (p.useCases[1].acceptanceCriteria = []), "1 caso de uso sem critério: UC02"],
    ["08", (p) => delete p.classDiagram.nodes[0].category, "1 classe sem categoria: Exemplar"],
    ["08", (p) => (p.classDiagram.nodes[0].category = "entity"), "1 entidade sem raiz: Exemplar"],
  ])("%s incompleta: diz o que falta (%#)", (numero, mudanca, falta) => {
    const { situacoes } = lerAtividades(raizCom({ [JSON_DO_CASE]: mudar(pronto(), mudanca) }));
    expect(situacoes.get(numero)).toMatchObject({ estado: "incompleta", falta: [falta] });
  });

  test("02: a classe tem o nome do conceito sem espaço ou o do código, e a operação que não guarda registro não vira classe", () => {
    const projeto = mudar(pronto(), (p) => {
      p.domainConcepts.push(
        { id: "c3", name: "Ordem de Serviço", category: "Processo", context: "Circulação" },
        { id: "c4", name: "Aquisição de exemplares", category: "Processo", context: "Circulação" },
        { id: "c5", name: "Entrega do Carro", category: "Processo", context: "Circulação" },
      );
      p.domainModel.glossary.push({ id: "g2", term: "aquisição de exemplares", codeName: "Pedido" });
      p.conceptualModel.nodes.push({ id: "n3", type: "uml_class", label: "OrdemDeServico" }, { id: "n4", type: "uml_class", label: "Pedido" });
      p.conceptualModel.edges.push({ id: "e2", sourceNodeId: "n3", targetNodeId: "n4" });
    });
    expect(lerAtividades(raizCom({ [JSON_DO_CASE]: projeto })).situacoes.get("02")).toMatchObject({ estado: "pronta", feito: "5 conceitos, 2 ligações, fora do desenho: Entrega do Carro", falta: [] });
    const semDesenho = mudar(pronto(), (p) => (p.conceptualModel = { nodes: [], edges: [] }));
    expect(lerAtividades(raizCom({ [JSON_DO_CASE]: semDesenho })).situacoes.get("02").falta).toEqual(["o desenho das ligações, no Modelo Conceitual"]);
  });

  test("06 e 07: o requisito que fica para depois não falta em lugar nenhum", () => {
    const projeto = mudar(pronto(), (p) => {
      p.requirementsDoc.functionalCategories[0].requirements[1].postponed = true;
      p.scheduleTasks.shift();
      p.useCases.pop();
    });
    const { situacoes } = lerAtividades(raizCom({ [JSON_DO_CASE]: projeto }));
    expect(situacoes.get("06")).toMatchObject({ estado: "pronta", feito: "1 tarefa, 1 requisito fica para depois", falta: [] });
    expect(situacoes.get("07").falta).toEqual([]);
  });

  test("06: no projeto antigo, o número no nome da tarefa também conta; e o requisito que nenhum caso de uso cita falta na 07", () => {
    const projeto = mudar(pronto(), (p) => {
      p.scheduleTasks[0] = { id: "t2", name: "[RF02] - Incluir Exemplar", assignedResourceIds: ["r"], startDate: "2027-03-01" };
      // O que o requisito guarda do caso de uso pode ter ficado para trás: vale o que o caso de uso diz
      p.requirementsDoc.functionalCategories[0].requirements[1].linkedUseCaseIds = ["DCU01"];
      p.useCases.pop();
    });
    const { situacoes } = lerAtividades(raizCom({ [JSON_DO_CASE]: projeto }));
    expect(situacoes.get("06").falta).toEqual([]);
    expect(situacoes.get("07").falta).toEqual([expect.stringMatching(/RF02/)]);
  });

  test("06: o término depois da data combinada é uma falta", () => {
    const projeto = mudar(pronto(), (p) => {
      p.endDate = "2027-03-31";
      p.scheduleTasks[1].endDate = "2027-06-09";
    });
    const lidas = lerAtividades(raizCom({ [JSON_DO_CASE]: projeto }));
    expect(lidas.situacoes.get("06").falta).toEqual(["caber no prazo: o término calculado é 09/06/2027, e a data combinada, 31/03/2027"]);
    expect(escreverTodas(lidas)).toMatch(/\[~\] 06 .*falta: caber no prazo$/m);
  });

  test("06: quem saiu da equipe não conta como responsável", () => {
    const projeto = mudar(pronto(), (p) => (p.resources = []));
    expect(lerAtividades(raizCom({ [JSON_DO_CASE]: projeto })).situacoes.get("06").falta).toEqual([expect.stringMatching(/^2 tarefas sem ninguém/)]);
  });

  test("os casos de uso que o botão criou, ainda sem critério, não contam como começo", () => {
    const projeto = mudar(pronto(), (p) => p.useCases.forEach((c) => (c.acceptanceCriteria = [])));
    expect(estados(raizCom({ [JSON_DO_CASE]: projeto }))["07"]).toBe("vazia");
  });

  test("09: as quatro ADRs do esqueleto não contam, e a que ainda é Proposta falta; 10: módulo e tabela por contexto", () => {
    const raiz = raizCom({ [JSON_DO_CASE]: pronto(), "docs/adr/0004-schema.md": ADR });
    expect(estados(raiz)).toMatchObject({ "09": "vazia", 10: "vazia" });
    escrever(raiz, "docs/adr/0005-aviso.md", ADR.replace("Aceita", "Proposta"));
    expect(lerAtividades(raiz).situacoes.get("09").falta).toEqual(["1 decisão ainda como Proposta: ADR-0005"]);
    expect(estados(raizCom(ateOBanco()))).toMatchObject({ "09": "pronta", 10: "pronta" });
  });

  test("07: o módulo de exemplo sai antes dos casos de uso", () => {
    const raiz = raizCom({ [JSON_DO_CASE]: pronto(), "docs/case/exemplo-acervo.json": { id: "ex", name: "Exemplo" } });
    expect(lerAtividades(raiz).situacoes.get("07")).toMatchObject({ estado: "incompleta", falta: ["tirar o módulo de exemplo: npm run remover:exemplo"] });
  });

  test("10: o atributo sem coluna é uma pergunta, e a atividade fica pronta assim mesmo", () => {
    const arquivos = ateOBanco();
    const { classDiagram, databaseModel } = arquivos[JSON_DO_CASE];
    classDiagram.nodes[0].attributes = [
      { name: "valor", type: "Decimal" }, { name: "comoOClienteRespondeu", type: "String" }, { name: "/atrasado", type: "Boolean" },
      { name: "avarias", type: "String[]" }, { name: "prateleira", type: "String" },
    ];
    databaseModel.tables[0].columns = [{ name: "valor_centavos" }, { name: "como_cliente_respondeu" }];
    databaseModel.tables.push({ schema: "circulacao", name: "avarias_do_exemplar", columns: [] });
    const lidas = lerAtividades(raizCom(arquivos));
    expect(lidas.situacoes.get("10")).toMatchObject({ estado: "pronta", falta: [], confira: ["1 atributo sem coluna com o nome dele: Exemplar.prateleira"] });
    expect(escreverUma(lidas, prepararAtividade(lidas, "10"))).toContain("  confira 1 atributo sem coluna com o nome dele: Exemplar.prateleira");
  });

  test("10: o id de outra classe sem coluna é uma falta, e o id da própria tabela não serve no lugar dele", () => {
    const arquivos = ateOBanco();
    const { classDiagram, databaseModel } = arquivos[JSON_DO_CASE];
    classDiagram.nodes[0].attributes = [{ name: "id", type: "String" }, { name: "obraId", type: "String" }, { name: "exemplarIds", type: "String[]" }];
    databaseModel.tables[0].columns = [{ name: "id", primaryKey: true }];
    expect(lerAtividades(raizCom(arquivos)).situacoes.get("10")).toMatchObject({
      estado: "incompleta", falta: ["1 id sem coluna: Exemplar.obraId"], confira: ["1 atributo sem coluna com o nome dele: Exemplar.exemplarIds"],
    });
  });

  test("10: uma classe e uma tabela que sobram no mesmo contexto são a mesma coisa com dois nomes", () => {
    const arquivos = ateOBanco();
    const { classDiagram, databaseModel } = arquivos[JSON_DO_CASE];
    classDiagram.nodes.push({ id: "m2", type: "uml_class", label: "Aviso", context: "Circulação", category: "aggregate root", attributes: [{ name: "texto", type: "String" }] });
    databaseModel.tables.push({ schema: "circulacao", name: "envios", columns: [{ name: "id", primaryKey: true }] });
    expect(lerAtividades(raizCom(arquivos)).situacoes.get("10").confira).toEqual(["1 atributo sem coluna com o nome dele: Aviso.texto"]);
  });

  test("08 e 10: o contexto em que tudo fica para depois não precisa de classe nem de módulo", () => {
    const comAvisos = (extra) => raizCom({
      ...ateOBanco(),
      [JSON_DO_CASE]: mudar(JSON.parse(JSON.stringify(ateOBanco()[JSON_DO_CASE])), (p) => {
        p.domainConcepts.push({ id: "c3", name: "Aviso", category: "Processo", context: "Avisos" });
        p.domainModel.contexts.push({ id: "y", name: "Avisos" });
        p.requirementsDoc.functionalCategories[0].requirements.push({ id: "RF03", name: "Avisar o atraso", actor: "Relógio", subConcept: "Aviso", ...extra });
      }),
    });
    expect(estados(comAvisos({ postponed: true }))).toMatchObject({ "08": "pronta", "10": "pronta" });
    expect(estados(comAvisos({}))).toMatchObject({ "08": "incompleta", "10": "incompleta" });
  });

  test("10: o contexto que mudou de nome no IACASE continua no módulo que a spec dele diz", () => {
    const raiz = raizCom(ateOBanco());
    gerarSpecs(raiz);
    const projeto = JSON.parse(readFileSync(join(raiz, JSON_DO_CASE), "utf8").replaceAll("Circulação", "Empréstimos"));
    escrever(raiz, JSON_DO_CASE, projeto);
    gerarSpecs(raiz);
    expect(lerAtividades(raiz).situacoes.get("10")).toMatchObject({ estado: "pronta", falta: [] });
  });

  test("15: vale o endereço que está no README", () => {
    const raiz = raizCom({ "README.md": "| Sistema | <!-- https://… --> |\n" });
    expect(estados(raiz)["15"]).toBe("vazia");
    escrever(raiz, "README.md", "| Sistema | https://biblioteca.onrender.com |\n");
    expect(lerAtividades(raiz).situacoes.get("15")).toMatchObject({ estado: "pronta", feito: "https://biblioteca.onrender.com" });
  });
});

const PLANO = "# Plano\n\n## UC02 · Incluir Exemplar\n";
const TAREFAS = `# Tarefas

## UC02 · Incluir Exemplar

### Atividade 12: o código, com o teste antes

- [x] T001 Domínio (\`[2.1]\`)
- [ ] T002 Fatia (\`[2.1]\`)

### Atividade 13: a tela

- [ ] T003 Tela (\`[2.1]\`)

### Atividade 14: a verificação

- [ ] T004 Revisão
`;

describe("as fatias", () => {
  const raizComFatias = () => {
    const raiz = raizCom(ateOBanco());
    gerarSpecs(raiz);
    return raiz;
  };

  test("as tarefas de cada caso de uso, por atividade", () => {
    const casos = lerTarefas(TAREFAS.replaceAll("\n", "\r\n"));
    expect(Object.fromEntries(casos.get("UC02"))).toEqual({
      12: { feitas: 1, total: 2, proxima: "T002" }, 13: { feitas: 0, total: 1, proxima: "T003" }, 14: { feitas: 0, total: 1, proxima: "T004" },
    });
  });

  test("as tarefas fora dos títulos das atividades não valem como plano, e a resposta diz o que falta", () => {
    const raiz = raizComFatias();
    escrever(raiz, "specs/001-circulacao/tasks.md", TAREFAS.replaceAll(/^### .*$/gm, ""));
    const lidas = lerAtividades(raiz);
    expect(prepararAtividade(lidas, "12", "UC02").pare).toEqual([expect.stringMatching(/^as tarefas do UC02 não estão separadas no tasks\.md/)]);
    expect(escreverUma(lidas, prepararAtividade(lidas, "11", "UC02"))).toMatch(/^Situação: as tarefas não estão separadas/m);
  });

  test("a próxima é a primeira do cronograma, e a que começou vem antes dela", () => {
    const raiz = raizComFatias();
    expect(lerAtividades(raiz).agora).toMatchObject({ atividade: "11", caso: "UC02", frase: "Elabore a atividade 11 do UC02" });
    escrever(raiz, "specs/001-circulacao/plan.md", PLANO.replace("UC02 · Incluir Exemplar", "UC01 · Incluir Empréstimo"));
    escrever(raiz, "specs/001-circulacao/tasks.md", TAREFAS.replace("UC02 · Incluir Exemplar", "UC01 · Incluir Empréstimo"));
    expect(lerAtividades(raiz).agora.frase).toBe("Elabore a atividade 12 do UC01");
    // Uma pendência das primeiras não tira a equipe da fatia que ela já começou: a tabela continua a mostrá-la
    const atrasado = mudar(JSON.parse(readFileSync(join(raiz, JSON_DO_CASE), "utf8")), (p) => Object.assign(p, { endDate: "2027-03-01", scheduleTasks: p.scheduleTasks.map((t) => ({ ...t, endDate: "2027-03-20" })) }));
    escrever(raiz, JSON_DO_CASE, atrasado);
    const lidas = lerAtividades(raiz);
    expect(lidas.situacoes.get("06").estado).toBe("incompleta");
    expect(lidas.agora.frase).toBe("Elabore a atividade 12 do UC01");
  });

  test("a que só atende requisito que ficou para depois sai da fila, e pedir por ela explica o motivo", () => {
    const raiz = raizComFatias();
    const projeto = mudar(JSON.parse(readFileSync(join(raiz, JSON_DO_CASE), "utf8")), (p) => (p.requirementsDoc.functionalCategories[0].requirements[1].postponed = true));
    escrever(raiz, JSON_DO_CASE, projeto);
    const lidas = lerAtividades(raiz);
    expect(lidas.agora.frase).toBe("Elabore a atividade 11 do UC01");
    expect(prepararAtividade(lidas, "11", "UC02").pare).toEqual([expect.stringMatching(/^o UC02 só atende requisito marcado com Fica para depois/)]);
    expect(escreverTodas(lidas)).toMatch(/para depois: UC02/);
  });

  test("ela anda pelas tarefas marcadas, e a Situação Implementada a encerra", () => {
    const raiz = raizComFatias();
    escrever(raiz, "specs/001-circulacao/plan.md", PLANO);
    const naAtividade = (tarefas) => {
      escrever(raiz, "specs/001-circulacao/tasks.md", tarefas);
      return atividadeDaFatia(lerAtividades(raiz).fatias.find(({ codigo }) => codigo === "UC02"));
    };
    expect(naAtividade(TAREFAS)).toBe("12");
    expect(naAtividade(TAREFAS.replace("[ ] T002", "[x] T002"))).toBe("13");
    expect(naAtividade(TAREFAS.replaceAll("[ ]", "[x]"))).toBe("14");
    const fatia = { ...lerAtividades(raiz).fatias[0], implementada: true };
    expect(atividadeDaFatia(fatia)).toBeNull();
  });

  test("a fatia terminada, com a pessoa ainda na branch dela, precisa ir para a main antes da próxima", () => {
    const raiz = raizComFatias();
    const spec = join(raiz, "specs/001-circulacao/spec.md");
    const agora = () => escreverTodas(lerAtividades(raiz)).split("\n").slice(-3).join("\n");
    escrever(raiz, ".git/HEAD", "ref: refs/heads/uc02-incluir-exemplar\n");
    expect(agora()).not.toMatch(/main/);
    writeFileSync(spec, readFileSync(spec, "utf8").replace(/(UC02[\s\S]*?\*\*Situação\*\*: )\S+/, "$1Implementada"));
    expect(agora()).toMatch(/^Antes: a fatia do UC02 está pronta, na branch uc02-incluir-exemplar\. Peça a um colega que leia o pull request, junte à main e volte a ela\.\nAgora: atividade 11/);
    escrever(raiz, ".git/HEAD", "ref: refs/heads/main\n");
    expect(agora()).not.toMatch(/Antes:/);
  });

  test("a resposta diz a branch, a fatia, em que ponto está e o que ler", () => {
    const raiz = raizComFatias();
    escrever(raiz, "specs/001-circulacao/plan.md", PLANO);
    escrever(raiz, "specs/001-circulacao/tasks.md", TAREFAS);
    escrever(raiz, "contracts/openapi/paths/circulacao.yaml", "");
    escrever(raiz, "contracts/db/migrations/0002_circulacao.sql", "");
    const lidas = lerAtividades(raiz);
    const texto = escreverUma(lidas, prepararAtividade(lidas, "12", "UC02"), raiz);
    expect(texto).toContain("Atividade 12 · Implementar a fatia com TDD: UC02 Incluir Exemplar, do contexto Circulação\n");
    expect(texto).toContain("Branch: uc02-incluir-exemplar   Fatia: circulacao/incluir-exemplar   Nos testes: spec 001\n");
    expect(texto).toContain("Situação: 1 de 2 tarefas feitas; a próxima é a T002\n");
    expect(texto).toContain("Leia: specs/001-circulacao/spec.md, specs/001-circulacao/plan.md, specs/001-circulacao/tasks.md, contracts/openapi/paths/circulacao.yaml, contracts/db/migrations/0002_circulacao.sql, docs/nucleo.md\n");
    expect(texto).toContain("Roteiro: docs/agente/12-implementar-a-fatia.md");
    expect(escreverTodas(lidas)).toMatch(/UC02 Incluir Exemplar\s+\[x\]\s+1\/2\s+0\/1\s+\[ \]\n\s+UC01 Incluir Empréstimo\s+\[ \]/);
  });
});

describe("dá para começar?", () => {
  const preparar = (arquivos, numero, codigo) => prepararAtividade(lerAtividades(raizCom(arquivos)), numero, codigo);

  test("anterior por fazer impede; incompleta, a pessoa decide", () => {
    const semRegras = mudar(pronto(), (p) => (p.requirementsDoc.businessRules = []));
    expect(preparar({ [JSON_DO_CASE]: semRegras }, "07")).toMatchObject({ pare: ["a atividade 04, Identificar regras de negócio e requisitos não funcionais, ainda não foi feita"], incompletas: [] });
    const semCampos = mudar(pronto(), (p) => delete p.requirementsDoc.functionalCategories[0].conceptFields.Exemplar);
    expect(preparar({ [JSON_DO_CASE]: semCampos }, "07")).toMatchObject({ pare: [], incompletas: ["atividade 03, Levantar os requisitos. Falta: 1 conceito sem campos: Exemplar"] });
    expect(preparar({}, "02").pare).toEqual([expect.stringMatching(/ainda não há projeto seu/)]);
  });

  test("a 15 não começa com o módulo de exemplo: tirado depois, a API não sobe mais no banco que já o recebeu", () => {
    const deExemplo = expect.stringMatching(/^o módulo de exemplo ainda está aqui.*npm run remover:exemplo/);
    expect(preparar({ [JSON_DO_CASE]: pronto(), [EXEMPLO]: pronto() }, "15").pare).toContainEqual(deExemplo);
    // Quem apagou o JSON à mão ainda tem a migration do exemplo
    expect(preparar({ [JSON_DO_CASE]: pronto(), "specs/001-exemplo-acervo/spec.md": "# Acervo" }, "15").pare).toContainEqual(deExemplo);
    expect(preparar({ [JSON_DO_CASE]: pronto() }, "15").pare).not.toContainEqual(deExemplo);
  });

  test("a 12 espera o plano; a 15, uma fatia pronta; o caso de uso tem de existir e tem de ser dito", () => {
    const raiz = raizCom(ateOBanco());
    gerarSpecs(raiz);
    const lidas = lerAtividades(raiz);
    expect(prepararAtividade(lidas, "11", "UC01").pare).toEqual([]);
    expect(prepararAtividade(lidas, "12", "UC01").pare).toEqual(["o UC01 ainda não tem plano e tarefas (atividade 11)"]);
    expect(prepararAtividade(lidas, "11", "UC09").pare).toEqual([expect.stringMatching(/^o UC09 não está em specs/)]);
    expect(prepararAtividade(lidas, "15").pare).toEqual(["nenhuma fatia passou pela atividade 14 ainda"]);
    expect(() => prepararAtividade(lidas, "12", null)).toThrow("npm run atividade -- 12 UC01");
    expect(() => prepararAtividade(lidas, "16", null)).toThrow("Elas vão de 01 a 15");
  });

  test("diz que arquivo do IACASE leu e quando ele mudou; sem projeto da pessoa, nada", () => {
    const raiz = raizCom({ [JSON_DO_CASE]: pronto(), [EXEMPLO]: {} });
    const agora = Date.now();
    const mudadoHa = (minutos) => {
      const quando = new Date(agora - minutos * 60_000);
      utimesSync(join(raiz, JSON_DO_CASE), quando, quando);
      return arquivoDoCase(raiz, agora);
    };
    expect(mudadoHa(0)).toBe("Arquivo do IACASE: docs/case/BIB-Projeto.json, mudado agora há pouco");
    expect(mudadoHa(1)).toMatch(/há 1 minuto$/);
    expect(mudadoHa(125)).toMatch(/há 2 horas$/);
    expect(mudadoHa(3 * 1440)).toMatch(/há 3 dias$/);
    expect(arquivoDoCase(raizCom({ [EXEMPLO]: {} }))).toBeNull();
  });

  test("o pedido chega de vários jeitos", () => {
    expect(lerPedido([])).toEqual({ numero: null, caso: null });
    expect(lerPedido(["7"])).toEqual({ numero: "07", caso: null });
    expect(lerPedido(["11", "UC01"])).toEqual({ numero: "11", caso: "UC01" });
    expect(lerPedido(["12", "do", "uc3"])).toEqual({ numero: "12", caso: "UC03" });
    expect(() => lerPedido(["circulacao"])).toThrow("Use: npm run atividade");
    expect(() => lerPedido(["11", "emprestar"])).toThrow("Use: npm run atividade");
  });
});
