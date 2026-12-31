// O rascunho que o agente de IA escreve no projeto do IACASE: o que o npm run case completa, o que ele recusa e o que ele conta que mudou.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, test } from "vitest";
import { conferirRascunho } from "./case.mjs";
import { completarRascunho } from "./lib/rascunho.mjs";

const ARQUIVO = "docs/case/BIB-Projeto.json";

/** Os exemplos dos roteiros são o formato que o agente copia: se um deles não passa, o roteiro está errado. */
const exemplos = ["04-regras", "07-casos-de-uso", "08-diagrama-de-classes"].map((roteiro) =>
  JSON.parse(/```json\n([\s\S]*?)```/.exec(readFileSync(join(import.meta.dirname, `../docs/agente/${roteiro}.md`), "utf8").replaceAll("\r\n", "\n"))[1]),
);

const vazio = () => ({
  id: "p1", acronym: "BIB", name: "Biblioteca", startDate: "2027-03-01", updatedAt: "2027-03-01T12:00:00.000Z",
  requirementsDoc: { generalVision: "", functionalCategories: [{ id: "c1", name: "Processos de Negócio", requirements: [] }, { id: "c2", name: "Relatórios", requirements: [] }], supplementaryRequirements: [] },
  useCases: [], scheduleTasks: [], classDiagram: { nodes: [], edges: [] },
});
const mudar = (projeto, comoMudar) => (comoMudar(projeto), projeto);

/** O que a pessoa já fez no IACASE quando pede o primeiro rascunho, também com nomes no lugar dos ids. */
const daPessoa = () => ({
  domainConcepts: [{ name: "Empréstimo", category: "Processo", description: "Da saída do exemplar até a devolução.", relatedEntities: ["aluno", "exemplar", "data prevista"] }],
  conceptualModel: {
    nodes: [{ label: "Exemplar", context: "Circulação" }, { label: "Emprestimo", context: "Circulação" }],
    edges: [{ sourceNodeId: "Exemplar", targetNodeId: "Emprestimo", sourceMultiplicity: "1", targetMultiplicity: "*" }],
  },
  domainModel: {
    subdomains: [{ name: "Circulação", responsibility: "Emprestar, devolver e reservar.", type: "Principal", justification: "É onde estão as regras próprias da biblioteca." }],
    contexts: [{ name: "Circulação", subdomainId: "Circulação", owns: "Os exemplares, os alunos e os empréstimos.", doesNotOwn: "Os dados da obra, que são do Acervo." }],
    externalSystems: [{ name: "Serviço de e-mail", description: "Entrega os avisos." }],
    relations: [{ supplierId: "Acervo", consumerId: "Circulação", teams: "Cliente e fornecedor", form: "Serviço de host aberto", channel: "Pergunta", passes: "título da obra", reason: "O balcão mostra o título, e quem o tem é o Acervo." }],
    glossary: [{ term: "Empréstimo", context: "Circulação", meaning: "Da saída do exemplar até a devolução.", codeName: "Emprestimo", forbidden: "locação, retirada" }],
    stateMachines: [
      {
        entity: "Exemplar", context: "Circulação", states: ["disponivel", "emprestado"],
        transitions: [{ to: "disponivel", event: "cadastrar exemplar" }, { from: "disponivel", to: "emprestado", event: "emprestar", condition: "menos de 3 empréstimos", rules: "RN-02" }],
      },
    ],
  },
});
const categoriasDaPessoa = () => [
  {
    name: "Processos de Negócio",
    requirements: [{ name: "Emprestar exemplar", actor: "Bibliotecária", purpose: "Registrar a saída de um exemplar, com a data prevista de devolução.", subConcept: "Empréstimo" }],
    conceptFields: {
      "Empréstimo": [
        { name: "Matrícula do aluno", type: "text", required: true },
        { name: "Situação", type: "select", required: true, readOnly: true, options: "Ativo, Devolvido, Cancelado" },
      ],
    },
  },
  {
    name: "Relatórios",
    requirements: [{ name: "Reservas por aluno", actor: "Bibliotecária", purpose: "Ver quem mais espera por livro num período." }],
    conceptFields: {
      "Reservas por aluno": [
        { name: "Data de início", type: "date", reportUsage: "filter" },
        { name: "Aluno", type: "text", reportUsage: "column" },
        { name: "Total de reservas", type: "number", reportUsage: "totalization" },
      ],
    },
  },
];

/** Um rascunho com o que o agente escreve: nomes no lugar dos ids, e nada do que é mecânico. */
const rascunho = () => {
  const [{ requirementsDoc: regras }, caso, classes] = exemplos;
  const functionalCategories = categoriasDaPessoa();
  for (const { requirements } of regras.functionalCategories) {
    for (const { name, ...oQueEntra } of requirements) Object.assign(functionalCategories.flatMap((c) => c.requirements).find((r) => r.name === name), oQueEntra);
  }
  const projeto = { ...vazio(), ...daPessoa(), requirementsDoc: { generalVision: "", ...regras, functionalCategories }, useCases: [caso] };
  projeto.domainModel.contexts.push({ name: "Acervo", subdomainId: "circulacao" });
  projeto.classDiagram = { nodes: [...classes.nodes, { label: "Exemplar", context: "Circulação", category: "aggregate root", attributes: ["id: String"] }], edges: classes.edges };
  return structuredClone(projeto);
};
const errosDe = (projeto) => completarRascunho(projeto).erros;

describe("o que ele completa", () => {
  test("os exemplos dos roteiros passam, e onde havia nome fica o id", () => {
    const projeto = rascunho();
    expect(errosDe(projeto)).toEqual([]);
    const { contexts, subdomains, relations, stateMachines } = projeto.domainModel;
    expect(contexts.map((c) => c.subdomainId)).toEqual([subdomains[0].id, subdomains[0].id]);
    expect(relations[0]).toMatchObject({ supplierId: contexts[1].id, consumerId: contexts[0].id });
    expect(new Set(contexts.map((c) => c.color)).size).toBe(2);
    const [maquina] = stateMachines;
    expect(maquina.states).toMatchObject([{ name: "disponivel" }, { name: "emprestado" }]);
    expect(maquina.transitions[0].from).toBeUndefined();
    expect(maquina.transitions[1]).toMatchObject({ from: maquina.states[0].id, to: maquina.states[1].id });
  });

  test("o caso de uso ganha o código, os passos, o desvio 2a e o número dos critérios, e fica ligado ao requisito nos dois sentidos", () => {
    const projeto = rascunho();
    completarRascunho(projeto);
    const [caso] = projeto.useCases;
    expect(caso).toMatchObject({ id: "DCU01", code: "UC01", actors: ["Bibliotecária", "Aluno"], linkedRequirementIds: ["RF01"] });
    expect(caso.mainFlow.map((p) => p.stepNumber)).toEqual([1, 2, 3]);
    expect(caso.alternativeFlows[0]).toMatchObject({ code: "2a", refStepNumber: 2 });
    expect(caso.acceptanceCriteria.map((c) => [c.number, c.origin])).toEqual([[1, "main"], [2, caso.alternativeFlows[0].id]]);
    expect(projeto.requirementsDoc.functionalCategories[0].requirements[0].linkedUseCaseIds).toEqual(["DCU01"]);
  });

  test("a classe ganha lugar, a linha ganha o id das duas pontas, e atributo e método escritos por extenso viram campos", () => {
    const projeto = rascunho();
    completarRascunho(projeto);
    const [aluno, emprestimo, exemplar] = projeto.classDiagram.nodes;
    expect(emprestimo).toMatchObject({ type: "uml_class", aggregateId: aluno.id });
    expect(emprestimo.attributes[2]).toMatchObject({ visibility: "-", name: "dataPrevista", type: "Date" });
    expect(aluno.methods[0]).toMatchObject({ visibility: "+", name: "tomarEmprestado", parameters: "exemplarId: String", returnType: "void" });
    expect(projeto.classDiagram.edges[1]).toMatchObject({ sourceNodeId: emprestimo.id, targetNodeId: exemplar.id, type: "reference" });
    const lugares = projeto.classDiagram.nodes.map(({ x, y }) => `${x},${y}`);
    expect(new Set(lugares).size).toBe(3);
  });

  test("a classe que a pessoa já pôs no desenho não sai do lugar", () => {
    const projeto = mudar(rascunho(), (p) => Object.assign(p.classDiagram.nodes[0], { x: 700, y: 300 }));
    completarRascunho(projeto);
    const [aluno, ...outras] = projeto.classDiagram.nodes;
    expect(aluno).toMatchObject({ x: 700, y: 300 });
    for (const classe of outras) expect(classe.x).toBeGreaterThan(900);
  });

  test("a classe que outra do agregado liga vai para a coluna seguinte, e a linha não passa por cima da vizinha", () => {
    const projeto = rascunho();
    const classe = (label, category) => ({ label, category, aggregateId: "Ordem", context: "Circulação", attributes: [], methods: [] });
    projeto.classDiagram = {
      nodes: [classe("Ordem", "aggregate root"), classe("Orcamento", "entity"), classe("PecaUsada", "entity"), classe("Servico", "entity"), classe("PecaOrcada", "entity")],
      edges: [["Ordem", "Orcamento"], ["Ordem", "PecaUsada"], ["Orcamento", "Servico"], ["Orcamento", "PecaOrcada"]].map(([sourceNodeId, targetNodeId]) => ({ sourceNodeId, targetNodeId })),
    };
    completarRascunho(projeto);
    const x = Object.fromEntries(projeto.classDiagram.nodes.map((c) => [c.label, c.x]));
    expect(x.Orcamento).toBe(x.PecaUsada);
    expect(x.Orcamento).toBeGreaterThan(x.Ordem);
    expect(x.Servico).toBe(x.PecaOrcada);
    expect(x.Servico).toBeGreaterThan(x.Orcamento);
  });

  test("o modelo conceitual é um desenho à parte: ganha os ids e o lugar dele, e o diagrama de classes não muda por causa disso", () => {
    const projeto = rascunho();
    const semConceitual = rascunho();
    delete semConceitual.conceptualModel;
    projeto.conceptualModel.nodes.push({ label: "Item do pedido" });
    expect(errosDe(projeto)).toEqual([]);
    completarRascunho(semConceitual);
    const { nodes, edges, isConceptual } = projeto.conceptualModel;
    expect(isConceptual).toBe(true);
    expect(edges[0]).toMatchObject({ sourceNodeId: nodes[0].id, targetNodeId: nodes[1].id, type: "association" });
    expect(new Set(nodes.map(({ x, y }) => `${x},${y}`)).size).toBe(3);
    expect(projeto.classDiagram).toEqual(semConceitual.classDiagram);
    expect(semConceitual.conceptualModel).toBeUndefined();
  });

  test("no modelo conceitual, dois conceitos ligados ficam mais perto do que os que não se ligam", () => {
    const projeto = rascunho();
    const nomes = ["Aluno", "Obra", "Multa", "Exemplar", "Reserva", "Emprestimo"];
    projeto.classDiagram = {
      isConceptual: true,
      nodes: nomes.map((label) => ({ label, context: "Circulação", attributes: [], methods: [] })),
      edges: [{ sourceNodeId: "Aluno", targetNodeId: "Emprestimo" }],
    };
    completarRascunho(projeto);
    const [aluno, emprestimo] = ["Aluno", "Emprestimo"].map((nome) => projeto.classDiagram.nodes.find((c) => c.label === nome));
    expect(Math.hypot(aluno.x - emprestimo.x, aluno.y - emprestimo.y)).toBeLessThan(120);
    expect(new Set(projeto.classDiagram.nodes.map(({ x, y }) => `${x},${y}`)).size).toBe(6);
  });

  test("até o primeiro caso de uso, o requisito posto no meio renumera os seguintes, e a tarefa acompanha", () => {
    const projeto = rascunho();
    projeto.useCases = [];
    completarRascunho(projeto);
    projeto.scheduleTasks = [{ id: "01", name: "Circulação · Emprestar exemplar", linkedRequirementIds: ["RF01"] }];
    const [processos] = projeto.requirementsDoc.functionalCategories;
    processos.requirements.unshift({ name: "Renovar empréstimo", actor: "Bibliotecária", purpose: "Dar mais prazo.", subConcept: "emprestimo" });
    expect(errosDe(projeto)).toEqual([]);
    expect(processos.requirements.map((r) => [r.id, r.name])).toEqual([["RF01", "Renovar empréstimo"], ["RF02", "Emprestar exemplar"]]);
    expect(projeto.scheduleTasks[0].linkedRequirementIds).toEqual(["RF02"]);
    expect(processos.requirements[0].subConcept).toBe("Empréstimo");
  });

  test("o texto que cita o requisito pelo número acompanha: a pergunta ao cliente, a regra e a visão geral", () => {
    const projeto = pronto((p) => {
      p.useCases = [];
      p.systemDescription = { text: "", questions: [{ id: "p", question: "O RF01 vale para professor? E o RF010?", answer: "Só o RF01." }] };
      Object.assign(p.requirementsDoc, { generalVision: "Começa pelo RF01." });
      p.requirementsDoc.businessRules[0].source = "A confirmar: veio do RF01";
      p.requirementsDoc.functionalCategories[0].requirements.unshift({ name: "Renovar empréstimo", actor: "Bibliotecária", purpose: "Dar mais prazo.", subConcept: "Empréstimo" });
    });
    expect(errosDe(projeto)).toEqual([]);
    expect(projeto.systemDescription.questions[0]).toMatchObject({ question: "O RF02 vale para professor? E o RF010?", answer: "Só o RF02." });
    expect(projeto.requirementsDoc).toMatchObject({ generalVision: "Começa pelo RF02.", businessRules: [{ source: "A confirmar: veio do RF02" }, {}] });
  });

  test("apagar todos os casos de uso não solta os números dos requisitos", () => {
    const projeto = pronto((p) => {
      Object.assign(p, { useCases: [], lastUseCaseNumber: 1 });
      p.requirementsDoc.functionalCategories[0].requirements.unshift({ name: "Renovar empréstimo", actor: "Bibliotecária", purpose: "Dar mais prazo.", subConcept: "Empréstimo" });
    });
    expect(errosDe(projeto)).toEqual([]);
    expect(projeto.requirementsDoc.functionalCategories.map((c) => c.requirements.map((r) => r.id))).toEqual([["RF03", "RF01"], ["RF02"]]);
  });

  test("com casos de uso, o número do requisito não muda mais, e o novo recebe o próximo que ninguém teve", () => {
    const projeto = pronto((p) => {
      p.lastRequirementNumber = 5;
      p.requirementsDoc.functionalCategories[0].requirements.unshift({ name: "Renovar empréstimo", actor: "Bibliotecária", purpose: "Dar mais prazo.", subConcept: "Empréstimo" });
    });
    expect(errosDe(projeto)).toEqual([]);
    expect(projeto.requirementsDoc.functionalCategories.map((c) => c.requirements.map((r) => r.id))).toEqual([["RF06", "RF01"], ["RF02"]]);
    expect(projeto.useCases[0].linkedRequirementIds).toEqual(["RF01"]);
  });

  test("a tarefa segue a posição na lista, e a predecessora pode vir pelo nome", () => {
    const projeto = mudar(vazio(), (p) => {
      p.scheduleTasks = [{ id: "02", name: "Contratos" }, { id: "01", name: "Circulação · Emprestar", predecessors: ["Contratos"] }, { id: "03", name: "Implantação", dependencies: ["01"] }];
    });
    expect(errosDe(projeto)).toEqual([]);
    expect(projeto.scheduleTasks.map((t) => [t.id, t.dependencies])).toEqual([["01", []], ["02", ["01"]], ["03", ["02"]]]);
    expect(projeto.scheduleTasks[1].predecessors).toEqual([{ taskId: "01", type: "FS", lagDays: 0 }]);
  });

  test("rodar de novo não muda nada", () => {
    const projeto = rascunho();
    completarRascunho(projeto);
    const antes = JSON.stringify(projeto);
    expect(completarRascunho(projeto)).toEqual({ erros: [], malFeitos: [], completados: 0 });
    expect(JSON.stringify(projeto)).toBe(antes);
  });
});

/** O projeto como a pessoa o deixou, já com ids e números. */
const pronto = (comoMudar = () => {}) => {
  const projeto = rascunho();
  completarRascunho(projeto);
  return mudar(projeto, comoMudar);
};

describe("o que é da pessoa não some nem muda de dono", () => {
  const tarefas = (...nomes) => nomes.map((name, i) => ({ id: `0${i + 1}`, name }));

  test("a predecessora pelo nome continua sendo ela, mesmo que esteja mais abaixo na lista", () => {
    const projeto = pronto((p) => {
      p.scheduleTasks = tarefas("Contratos", "Emprestar", "Devolver", "Reservar");
      const [reservar] = p.scheduleTasks.splice(3, 1);
      p.scheduleTasks.splice(1, 0, { ...reservar, predecessors: ["Devolver"] });
    });
    expect(errosDe(projeto)).toEqual([]);
    expect(projeto.scheduleTasks.map(({ id, name, dependencies }) => [id, name, ...dependencies])).toEqual([["01", "Contratos"], ["02", "Reservar", "04"], ["03", "Emprestar"], ["04", "Devolver"]]);
  });

  test("tarefas que esperam uma pela outra são recusadas", () => {
    const projeto = pronto((p) => (p.scheduleTasks = [{ name: "A", predecessors: ["B"] }, { name: "B", predecessors: ["A"] }, { name: "C", predecessors: ["A"] }]));
    expect(errosDe(projeto)).toEqual([expect.stringMatching(/"A", "B": uma espera pela outra/)]);
  });

  test("os campos escritos com o conceito em outra grafia se juntam aos que já estavam lá", () => {
    const projeto = pronto((p) => {
      const [categoria] = p.requirementsDoc.functionalCategories;
      categoria.conceptFields["empréstimo"] = [{ name: "Curso", type: "text" }];
      categoria.conceptPrototypes = { "empréstimo": "desenho" };
    });
    expect(errosDe(projeto)).toEqual([]);
    const [{ conceptFields, conceptPrototypes }] = projeto.requirementsDoc.functionalCategories;
    expect(Object.keys(conceptFields)).toEqual(["Empréstimo"]);
    expect(conceptFields["Empréstimo"].map((c) => c.name)).toEqual(["Matrícula do aluno", "Situação", "Curso"]);
    expect(conceptPrototypes).toEqual({ "Empréstimo": "desenho" });
  });

  test("a regra nova não herda o número de uma apagada que um critério ainda cita", () => {
    const projeto = pronto((p) => {
      p.useCases[0].acceptanceCriteria[0].rules = "RN-12";
      p.requirementsDoc.businessRules.push({ statement: "Outra regra." });
    });
    expect(errosDe(projeto)).toEqual([expect.stringMatching(/cita a RN-12, que não está/)]);
    expect(projeto.requirementsDoc.businessRules.at(-1).id).toBe("RN-13");
  });

  test("o passo novo no meio renumera os seguintes, e o desvio que já existia vai com o dele", () => {
    const projeto = pronto((p) => {
      const [caso] = p.useCases;
      caso.mainFlow.splice(1, 0, "O sistema confere a matrícula.");
      caso.alternativeFlows.unshift({ refStepNumber: 2, title: "Matrícula trancada", steps: ["O sistema recusa."] }, { refStepNumber: 3, title: "Exemplar reservado", steps: ["O sistema recusa."] });
    });
    expect(errosDe(projeto)).toEqual([]);
    const [caso] = projeto.useCases;
    expect(caso.mainFlow.map((p) => p.stepNumber)).toEqual([1, 2, 3, 4]);
    expect(caso.alternativeFlows.map((f) => [f.code, f.title])).toEqual([["2a", "Matrícula trancada"], ["3b", "Exemplar reservado"], ["3a", "Aluno com 3 empréstimos ativos"]]);
  });

  test("a multiplicidade que a pessoa apagou não volta, e as linhas que só o IACASE desenha passam", () => {
    const projeto = pronto((p) => {
      Object.assign(p.classDiagram.edges[0], { sourceMultiplicity: "", targetMultiplicity: "" });
      p.classDiagram.edges.push({ id: "x1", sourceNodeId: p.classDiagram.nodes[0].id, targetNodeId: p.classDiagram.nodes[1].id, type: "association_class_connector" });
    });
    expect(completarRascunho(projeto)).toMatchObject({ erros: [], completados: 0 });
    expect(projeto.classDiagram.edges[0]).toMatchObject({ sourceMultiplicity: "", targetMultiplicity: "" });
  });

  test("o projeto antigo guarda o requisito no nome da tarefa e num campo só, e os dois acompanham o número", () => {
    const projeto = pronto((p) => {
      p.useCases = [];
      p.scheduleTasks = [{ id: "01", name: "[RF01] - Emprestar exemplar", linkedRequirementId: "RF01" }];
      const [categoria] = p.requirementsDoc.functionalCategories;
      categoria.requirements.unshift({ name: "Devolver exemplar", actor: "Bibliotecária", purpose: "Receber de volta.", subConcept: "Empréstimo" });
    });
    expect(errosDe(projeto)).toEqual([]);
    expect(projeto.scheduleTasks[0]).toMatchObject({ name: "[RF02] - Emprestar exemplar", linkedRequirementId: "RF02" });
  });

  test("a categoria com outra grafia ainda é a raiz do agregado", () => {
    expect(errosDe(mudar(rascunho(), (p) => (p.classDiagram.nodes[0].category = "Aggregate Root")))).toEqual([]);
  });
});

describe("o que ele recusa, com o lugar e o que se aceita", () => {
  test.each([
    ["valor fora da lista", (p) => (p.domainModel.relations[0].channel = "Evento"), /Ligação Acervo → Circulação: "channel" não pode ser "Evento"\. Use Pergunta, Aviso/],
    ["regra que não existe", (p) => (p.useCases[0].acceptanceCriteria[0].rules = "RN-09"), /Critério \[1\.1\]: cita a RN-09/],
    ["atributo sem tipo", (p) => (p.classDiagram.nodes[0].attributes = [{ name: "dataPrevista" }]), /atributo "dataPrevista": falta "type"/],
    ["método sem nome", (p) => (p.classDiagram.nodes[0].methods = [{ returnType: "void" }]), /método: falta "name"/],
    ["contexto que não existe", (p) => (p.useCases[0].context = "Balcão"), /UC01 \(Emprestar exemplar\): o contexto "Balcão" não está/],
    ["ligação para quem não está no mapa", (p) => (p.domainModel.relations[0].supplierId = "Catálogo"), /não há contexto nem sistema externo com esse nome/],
    ["desvio de um passo que o fluxo não tem", (p) => (p.useCases[0].alternativeFlows[0].refStepNumber = 7), /"refStepNumber" é 7, e o fluxo principal tem 3 passos/],
    ["requisito sem conceito", (p) => (p.requirementsDoc.functionalCategories[0].requirements[0].subConcept = "Locação"), /RF01 \(Emprestar exemplar\): "subConcept" é "Locação"/],
    ["número de regra repetido", (p) => p.requirementsDoc.businessRules.push({ id: "RN-2", statement: "Outra." }), /o número RN-02 aparece duas vezes/],
    ["atributo no modelo conceitual", (p) => (p.conceptualModel.nodes[0].attributes = ["id: String"]), /Classe "Exemplar" do modelo conceitual: ali só vão o nome e as linhas/],
    ["linha do modelo conceitual para uma classe que só está no outro desenho", (p) => (p.conceptualModel.edges[0].targetNodeId = "Aluno"), /do modelo conceitual: "targetNodeId" aponta para "Aluno", e não há classe com esse nome/],
    ["classe com acento", (p) => (p.classDiagram.nodes[1].label = "Empréstimo"), /Classe "Empréstimo": o nome não pode ter acento/],
    ["dois requisitos com o nome do caso de uso", (p) => p.requirementsDoc.functionalCategories[1].requirements.push({ name: "Emprestar exemplar", actor: "Bibliotecária", purpose: "Ver os do dia." }), /há 2 requisitos com esse nome \(RF01 e RF03\)/],
    ["dois conceitos com o mesmo nome", (p) => p.domainConcepts.push({ name: "empréstimo", category: "Processo" }), /Há dois conceitos chamados "empréstimo"/],
    ["dois passos com o mesmo número", (p) => (p.useCases[0].mainFlow = [{ stepNumber: 1, action: "Um." }, { stepNumber: 2, action: "Dois." }, { stepNumber: 2, action: "Novo." }]), /há dois passos com o número 2/],
    ["texto onde vai um item", (p) => p.domainConcepts.push("Multa"), /"domainConcepts" de "Biblioteca" tem "Multa" onde vai um item com campos/],
    ["texto onde vai uma lista", (p) => (p.useCases[0].mainFlow = "Emprestar."), /"mainFlow" de "Emprestar exemplar" precisa ser uma lista/],
    ["vazio no meio dos passos", (p) => p.useCases[0].mainFlow.push(null), /"mainFlow" de "Emprestar exemplar" tem null/],
    ["texto nas predecessoras", (p) => (p.scheduleTasks = [{ name: "Contratos", predecessors: "Outra" }]), /"predecessors" de "Contratos" precisa ser uma lista/],
    ["atributo que não se entende", (p) => p.classDiagram.nodes[0].attributes.push("data prevista"), /não entendi o atributo "data prevista"/],
  ])("%s", (_, estragar, mensagem) => {
    expect(errosDe(mudar(rascunho(), estragar)).join("\n")).toMatch(mensagem);
  });

  test("a mesma classe em dois contextos se diz com o contexto na frente", () => {
    const comDuas = (alvo) => mudar(rascunho(), (p) => {
      p.classDiagram.nodes.push({ label: "Aluno", context: "Acervo", category: "aggregate root" });
      p.classDiagram.nodes[1].aggregateId = alvo;
      p.classDiagram.edges = [];
    });
    expect(errosDe(comDuas("Aluno")).join()).toMatch(/há 2\. Escreva "Circulação\/Aluno" ou "Acervo\/Aluno"/);
    expect(errosDe(comDuas("Circulação/Aluno"))).toEqual([]);
  });
});

describe("o arquivo em docs/case/", () => {
  const pastas = [];
  afterEach(() => pastas.splice(0).forEach((p) => rmSync(p, { recursive: true, force: true })));
  const raizCom = (arquivos) => {
    const raiz = mkdtempSync(join(tmpdir(), "case "));
    pastas.push(raiz);
    for (const [caminho, conteudo] of Object.entries(arquivos)) {
      mkdirSync(dirname(join(raiz, caminho)), { recursive: true });
      writeFileSync(join(raiz, caminho), typeof conteudo === "string" ? conteudo : JSON.stringify(conteudo, null, 2));
    }
    return raiz;
  };
  const ler = (raiz) => readFileSync(join(raiz, ARQUIVO), "utf8");
  const semCommit = () => null;

  test("com erro, nada é gravado", () => {
    const raiz = raizCom({ [ARQUIVO]: mudar(rascunho(), (p) => (p.useCases[0].context = "Balcão")) });
    const antes = ler(raiz);
    expect(conferirRascunho(raiz, semCommit).erros).toHaveLength(1);
    expect(ler(raiz)).toBe(antes);
  });

  test("conta o que entrou, mudou e saiu desde o último commit, e as regras que o agente supôs", () => {
    const antes = rascunho();
    completarRascunho(antes);
    const depois = mudar(structuredClone(antes), (p) => {
      p.domainModel.contexts.push({ name: "Avisos" });
      p.requirementsDoc.businessRules[0].statement = "Cada aluno pode manter no máximo 4 empréstimos ativos.";
      p.requirementsDoc.businessRules.push({ statement: "O aviso sai em até 1 dia.", source: "A confirmar: o cliente não disse o prazo" });
      p.domainModel.glossary = [];
    });
    const { mudancas, aConfirmar, erros } = conferirRascunho(raizCom({ [ARQUIVO]: depois }), () => antes);
    expect(erros).toEqual([]);
    expect(mudancas).toEqual([
      { parte: "Regras", entrou: ["RN-08"], mudou: ["RN-02"], saiu: [] },
      { parte: "Contextos", entrou: ["Avisos"], mudou: [], saiu: [] },
      { parte: "Linguagem", entrou: [], mudou: [], saiu: ["Empréstimo"] },
    ]);
    expect(aConfirmar.map((r) => r.id)).toEqual(["RN-07", "RN-08"]);
  });

  test("a dúvida vai para as perguntas ao cliente, e não para o meio do caso de uso", () => {
    const antes = rascunho();
    completarRascunho(antes);
    const comPergunta = mudar(structuredClone(antes), (p) => (p.systemDescription = { text: "", questions: [{ question: "UC01: o dia do empréstimo conta? Supus que não." }] }));
    const raiz = raizCom({ [ARQUIVO]: comPergunta });
    expect(conferirRascunho(raiz, () => antes)).toMatchObject({ erros: [], mudancas: [{ parte: "Perguntas", entrou: ["UC01: o dia do empréstimo conta? Supus que não."] }] });
    expect(JSON.parse(ler(raiz)).systemDescription.questions[0].id).toBe("pergunta-1");
    const noTexto = mudar(structuredClone(antes), (p) => (p.useCases[0].mainFlow[0].action += " (A confirmar: o dia conta?)"));
    expect(conferirRascunho(raizCom({ [ARQUIVO]: noTexto }), () => antes).erros).toEqual([expect.stringMatching(/tem "A confirmar" no texto/)]);
  });

  test("o número do que saiu do arquivo não vai para outro", () => {
    const antes = pronto((p) => p.requirementsDoc.functionalCategories[1].requirements.push({ name: "Empréstimos por mês", actor: "Bibliotecária", purpose: "Ver o movimento.", linkedUseCaseIds: [] }));
    completarRascunho(antes);
    const semNada = raizCom({ [ARQUIVO]: antes });
    expect(conferirRascunho(semNada, () => structuredClone(antes)).erros).toEqual([]);
    expect(JSON.parse(ler(semNada))).not.toHaveProperty("lastRequirementNumber");

    const depois = mudar(structuredClone(antes), (p) => {
      p.requirementsDoc.functionalCategories[1].requirements.pop();
      p.requirementsDoc.functionalCategories[0].requirements.push({ name: "Renovar empréstimo", actor: "Bibliotecária", purpose: "Dar mais prazo.", subConcept: "Empréstimo" });
      p.useCases = [];
    });
    const raiz = raizCom({ [ARQUIVO]: depois });
    expect(conferirRascunho(raiz, () => antes).erros).toEqual([]);
    const gravado = JSON.parse(ler(raiz));
    expect(gravado.requirementsDoc.functionalCategories.map((c) => c.requirements.map((r) => r.id))).toEqual([["RF01", "RF04"], ["RF02"]]);
    expect(gravado).toMatchObject({ lastRequirementNumber: 3, lastUseCaseNumber: 1 });
  });

  test("mudar só a ordem e as predecessoras das tarefas aparece na lista", () => {
    const tarefas = ["Contratos", "Emprestar", "Devolver"].map((name) => ({ name }));
    const antes = pronto((p) => (p.scheduleTasks = tarefas));
    completarRascunho(antes);
    const depois = mudar(structuredClone(antes), (p) => {
      p.scheduleTasks.reverse();
      p.scheduleTasks[0].predecessors = ["Contratos"];
    });
    const { mudancas, mudou } = conferirRascunho(raizCom({ [ARQUIVO]: depois }), () => antes);
    expect(mudou).toBe(true);
    expect(mudancas).toEqual([
      { parte: "Projeto", entrou: [], mudou: ["ordem das tarefas"], saiu: [] },
      { parte: "Tarefas", entrou: [], mudou: ["Devolver"], saiu: [] },
    ]);
  });

  test("o que já estava torto no último commit vira aviso, e o que veio com o rascunho é erro", () => {
    const antes = pronto((p) => (p.requirementsDoc.functionalCategories[0].conceptFields.Multa = [{ id: "campo-1", name: "Valor", type: "text", required: false, readOnly: false }]));
    const raiz = raizCom({ [ARQUIVO]: antes });
    const { erros, avisos } = conferirRascunho(raiz, () => structuredClone(antes));
    expect(erros).toEqual([]);
    expect(avisos).toEqual([expect.stringMatching(/Campos de "Multa": nenhum requisito/)]);
    expect(JSON.parse(ler(raiz)).requirementsDoc.functionalCategories[0].conceptFields.Multa).toHaveLength(1);

    const outra = raizCom({ [ARQUIVO]: antes });
    expect(conferirRascunho(outra, () => pronto()).erros).toHaveLength(1);
  });

  test("quando o modelo conceitual vira diagrama de classes, o desenho se refaz, a não ser que a pessoa o tenha arrumado", () => {
    const conceitual = pronto((p) => {
      p.classDiagram.isConceptual = true;
      for (const classe of p.classDiagram.nodes) for (const campo of ["x", "y", "width", "height"]) delete classe[campo];
    });
    completarRascunho(conceitual);
    const classes = mudar(structuredClone(conceitual), (p) => delete p.classDiagram.isConceptual);
    const lugares = (raiz) => JSON.parse(ler(raiz)).classDiagram.nodes.map(({ x, y }) => [x, y]);
    const raiz = raizCom({ [ARQUIVO]: classes });
    conferirRascunho(raiz, () => structuredClone(conceitual));
    expect(lugares(raiz)).not.toEqual(conceitual.classDiagram.nodes.map(({ x, y }) => [x, y]));

    const arrumado = mudar(structuredClone(classes), (p) => Object.assign(p.classDiagram.nodes[0], { x: 900, y: 500 }));
    const outra = raizCom({ [ARQUIVO]: arrumado });
    conferirRascunho(outra, () => structuredClone(conceitual));
    expect(lugares(outra)).toEqual(arrumado.classDiagram.nodes.map(({ x, y }) => [x, y]));
  });

  test("a data só muda quando o projeto mudou: é por ela que o IACASE sabe qual é o mais novo", () => {
    const completo = pronto();
    const igual = raizCom({ [ARQUIVO]: completo });
    conferirRascunho(igual, () => structuredClone(completo));
    expect(JSON.parse(ler(igual)).updatedAt).toBe(completo.updatedAt);

    const outro = raizCom({ [ARQUIVO]: { ...completo, description: "Outra." } });
    conferirRascunho(outro, () => structuredClone(completo));
    expect(JSON.parse(ler(outro)).updatedAt).not.toBe(completo.updatedAt);

    const recemSalvo = raizCom({ [ARQUIVO]: completo });
    const naHora = new Date(completo.updatedAt);
    utimesSync(join(recemSalvo, ARQUIVO), naHora, naHora);
    conferirRascunho(recemSalvo, semCommit);
    expect(JSON.parse(ler(recemSalvo)).updatedAt).toBe(completo.updatedAt);
  });

  test("sem projeto, com dois ou só com o exemplo, ele diz o que fazer", () => {
    expect(() => conferirRascunho(raizCom({ "docs/case/exemplo-acervo.json": rascunho() }), semCommit)).toThrow(/Novo Projeto/);
    expect(() => conferirRascunho(raizCom({ [ARQUIVO]: rascunho(), "docs/case/BIB-Projeto (1).json": rascunho() }), semCommit)).toThrow(/mais de um projeto/);
    expect(() => conferirRascunho(raizCom({ [ARQUIVO]: "{" }), semCommit)).toThrow(/não é um JSON válido/);
  });
});
