// Os documentos que saem do projeto do VargasCode IACASE: requisitos, domínio, classes e os três trechos do AGENTS.md.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, test } from "vitest";
import { conferirCriterios } from "./criterios.mjs";
import { oQueFaltaNoAgentsMd } from "./lib/documentos.mjs";
import { conferirDocumentos, conferirSpecs, gerarDocumentos, gerarSpecs } from "./lib/specs.mjs";

const JSON_DO_CASE = "docs/case/BIB-Projeto.json";
const EXEMPLO = "docs/case/exemplo-acervo.json";
const DESCRICAO = "docs/requisitos/descricao.md";
const REQUISITOS = "docs/requisitos/requisitos.md";
const DOMINIO = "docs/dominio.md";
const CLASSES = "docs/analise/classes.md";
const GERADOS = [CLASSES, DOMINIO, DESCRICAO, REQUISITOS];

const trecho = (nome) => `<!-- [specs:${nome}:inicio] -->\n<!-- [specs:${nome}:fim] -->\n`;
const AGENTS = `# AGENTS.md\n\n## Visão do sistema\n\n${trecho("visao")}\n## Módulos\n\n${trecho("modulos")}\n## Glossário\n\n${trecho("glossario")}\n## Regras\n\nAs nossas.\n`;

const casoDeUso = (extra = {}) => ({
  id: "DCU03", code: "UC03", name: "Incluir Empréstimo", summary: "", primaryActor: "Bibliotecária", context: "Circulação",
  mainFlow: [{ stepNumber: 1, action: "O sistema grava." }], alternativeFlows: [], linkedRequirementIds: ["RF13"],
  acceptanceCriteria: [{ number: 1, origin: "main", given: "um aluno", when: "empresta", then: "grava", rules: "RN-01" }],
  ...extra,
});
const classe = (id, label, extra = {}) => ({ id, type: "uml_class", label, attributes: [], methods: [], ...extra });
const atributo = (name, type = "String") => ({ visibility: "-", name, type });

/** Um projeto com todas as partes do IACASE. */
const completo = () => ({
  id: "p1",
  name: "Biblioteca",
  requirementsDoc: {
    generalVision: "Emprestar e devolver exemplares.",
    clientDescription: "A biblioteca da universidade.",
    userDescription: "Alunos e bibliotecária.",
    functionalCategories: [
      {
        id: "k1", name: "Processos", description: "O que acontece no balcão.",
        conceptFields: { Empréstimo: [{ id: "f1", name: "Situação", type: "select", required: true, readOnly: true, options: "Ativo, Devolvido" }, { id: "f2", name: "Observação", type: "textarea", required: false, readOnly: false, options: "Era, Lista" }] },
        requirements: [{ id: "RF13", name: "Incluir Empréstimo", actor: "Bibliotecária", purpose: "Registrar a saída.", subConcept: "Empréstimo", businessRuleIds: ["RN-01"], supplementaryIds: ["RNF01"] }],
      },
      {
        id: "k2", name: "Relatórios", description: "",
        conceptFields: { "relatorio-1": [{ id: "f3", name: "Período", type: "date", reportUsage: "filter" }, { id: "f4", name: "Aluno", type: "text", reportUsage: "column", options: "Ana, Beto" }] },
        requirements: [{ id: "RF20", name: "Multas do mês", actor: "Bibliotecária", purpose: "Ver as multas.", subConcept: "Multas do mês", reportKey: "relatorio-1" }],
      },
    ],
    supplementaryRequirements: [
      { id: "RNF01", category: "Desempenho", name: "Balcão", description: "Não segura a fila.", measure: "95% em 1 segundo." },
      { id: "RNF02", category: "Segurança", name: "Registro", description: "Toda mudança fica registrada.", appliesToAll: true },
      { id: "RNF03", category: "Legal", name: "LGPD", description: "O aluno vê só os dados dele." },
    ],
    businessRules: [
      { id: "RN-01", statement: "Aluno com multa não retira exemplar.", type: "Restrição", source: "Regulamento, art. 5" },
      { id: "RN-07", statement: "Exemplar baixado não volta.", type: "Fato" },
    ],
  },
  domainConcepts: [{ id: "c1", name: "Empréstimo", description: "Da saída até a devolução.", context: "Circulação" }, { id: "c2", name: "Obra", description: "O livro como título.", context: "Acervo" }],
  domainModel: {
    subdomains: [{ id: "s1", name: "Balcão", responsibility: "Emprestar e devolver.", type: "Principal", justification: "Tem as regras próprias." }],
    contexts: [
      { id: "x1", name: "Circulação", subdomainId: "s1", owns: "Exemplares e empréstimos", doesNotOwn: "O título da obra" },
      { id: "x2", name: "Acervo", owns: "Obras", doesNotOwn: "Exemplares" },
      { id: "x3", name: "Avisos", owns: "E-mails", doesNotOwn: "Reservas" },
    ],
    externalSystems: [{ id: "e1", name: "Secretaria", description: "Diz se a matrícula está ativa." }],
    relations: [
      { id: "r1", supplierId: "x2", consumerId: "x1", teams: "Cliente e fornecedor", form: "Serviço de host aberto", channel: "Pergunta", passes: "título da obra", reason: "A tela mostra o título." },
      { id: "r2", supplierId: "x1", consumerId: "x3", form: "Linguagem publicada", channel: "Aviso", passes: "ExemplarDevolvido v1" },
      { id: "r3", supplierId: "e1", consumerId: "x1", form: "Camada anticorrupção", channel: "Pergunta", passes: "situação da matrícula" },
      { id: "r4", supplierId: "apagado", consumerId: "x1" },
    ],
    glossary: [{ id: "g1", term: "Exemplar", context: "Circulação", meaning: "A cópia física.", codeName: "Exemplar", forbidden: "livro, volume" }],
    stateMachines: [
      {
        id: "m1", entity: "Exemplar", context: "Circulação",
        states: [{ id: "a", name: "Disponível" }, { id: "b", name: "Em empréstimo" }, { id: "c", name: "Baixado" }],
        transitions: [
          { id: "t1", to: "a", event: "cadastrar" },
          { id: "t2", from: "a", to: "b", event: "emprestar", condition: "sem multa", rules: "RN-01" },
          { id: "t3", from: "b", to: "a", event: "devolver" },
          { id: "t4", from: "a", to: "c", event: "dar baixa", rules: "RN-07" },
        ],
      },
    ],
  },
  useCases: [casoDeUso()],
  classDiagram: {
    nodes: [
      classe("n2", "Emprestimo", { context: "Circulação", category: "entity", aggregateId: "n1", attributes: [atributo("id"), atributo("exemplarId")] }),
      classe("n1", "Aluno", { context: "Circulação", category: "aggregate root", attributes: [atributo("id")], methods: [{ visibility: "+", name: "tomarEmprestado", parameters: "exemplarId: String", returnType: "Emprestimo" }] }),
      classe("n3", "Exemplar", { context: "Circulação", category: "aggregate root", attributes: [atributo("id"), atributo("obraId")] }),
      classe("n4", "Obra", { context: "Acervo", category: "aggregate root", attributes: [atributo("id")] }),
    ],
    edges: [
      { id: "l1", sourceNodeId: "n1", targetNodeId: "n2", type: "association", sourceMultiplicity: "1", targetMultiplicity: "0..*" },
      { id: "l0", sourceNodeId: "n2", targetNodeId: "n3", type: "reference", sourceMultiplicity: "*", targetMultiplicity: "1" },
    ],
  },
});
/** Um projeto de antes do Modelo de Domínio. */
const antigo = () => {
  const { domainModel, classDiagram, ...resto } = completo();
  return { ...resto, classDiagram: { ...classDiagram, nodes: classDiagram.nodes.map(({ context, category, aggregateId, ...no }) => no) } };
};
const mudar = (projeto, comoMudar) => (comoMudar(projeto), projeto);

const pastas = [];
afterEach(() => pastas.splice(0).forEach((p) => rmSync(p, { recursive: true, force: true })));
function raizCom(arquivos) {
  const raiz = mkdtempSync(join(tmpdir(), "documentos "));
  pastas.push(raiz);
  for (const [caminho, conteudo] of Object.entries(arquivos)) escrever(raiz, caminho, conteudo);
  return raiz;
}
function escrever(raiz, caminho, conteudo) {
  mkdirSync(dirname(join(raiz, caminho)), { recursive: true });
  writeFileSync(join(raiz, caminho), typeof conteudo === "string" ? conteudo : JSON.stringify(conteudo));
}
const ler = (raiz, caminho) => readFileSync(join(raiz, caminho), "utf8");
/** Gera com este projeto e devolve um documento. */
const gerado = (projeto, caminho) => {
  const raiz = raizCom({ [JSON_DO_CASE]: projeto, "AGENTS.md": AGENTS });
  gerarSpecs(raiz);
  return ler(raiz, caminho);
};

describe("o que cada documento diz", () => {
  test("requisitos.md: requisitos por conceito com os campos, regras com quem as usa e o alcance de cada RNF", () => {
    const texto = gerado(completo(), REQUISITOS);
    expect(texto).toMatch(/^# Requisitos: Biblioteca\n\n<!-- Gerado pelo comando npm run specs, a partir de docs\/case\/BIB-Projeto\.json\.\n {5}Não edite: /);
    expect(texto).toContain("## 1. Visão geral\n\nEmprestar e devolver exemplares.\n\n**Cliente**: A biblioteca da universidade.\n\n**Quem usa**: Alunos e bibliotecária.");
    expect(texto).toContain("### Processos\n\nO que acontece no balcão.\n\n#### Empréstimo\n\nDa saída até a devolução. Contexto: Circulação.");
    expect(texto).toContain("| `RF13` Incluir Empréstimo | Bibliotecária | Registrar a saída. | RN-01 | RNF01 |");
    expect(texto).toContain("**Campos de Empréstimo**\n\n| Campo | Tipo | Uso | Observação |\n|---|---|---|---|\n| Situação | lista, uma opção | obrigatório, só leitura | Opções: Ativo, Devolvido. |\n| Observação | texto longo | opcional | — |");
    // A observação já foi uma lista: as opções que o IACASE ainda guarda, e não mostra, ficam de fora.
    // O relatório tem os campos pela reportKey, e o que o IACASE guarda na coluna é um exemplo, e não uma opção.
    expect(texto).toContain("#### Multas do mês\n");
    expect(texto).toContain("| Período | data | filtro | — |\n| Aluno | texto | coluna | Exemplos: Ana, Beto. |");
    expect(texto).toContain("### Conceitos ainda sem requisito\n\n- **Obra** · O livro como título. · Contexto: Acervo.");
    expect(texto).toContain("| `RN-01` | Aluno com multa não retira exemplar. | restrição | Regulamento, art. 5 | RF13 |");
    expect(texto).toContain("| `RNF01` Balcão (desempenho) | Não segura a fila. | 95% em 1 segundo. | RF13 |");
    expect(texto).toContain("| `RNF02` Registro (segurança) | Toda mudança fica registrada. | — | o sistema todo |");
    expect(texto).toContain("| `RNF03` LGPD (legal) | O aluno vê só os dados dele. | — | ainda não diz |");
  });

  test("dominio.md: as cinco seções, com o mapa e os estados em Mermaid e as regras de cada contexto", () => {
    const texto = gerado(completo(), DOMINIO);
    expect([...texto.matchAll(/^## (.*)$/gm)].map(([, titulo]) => titulo)).toEqual(["1. Subdomínios", "2. Contextos delimitados", "3. Mapa de contexto", "4. Linguagem ubíqua", "5. Estados"]);
    expect(texto).toContain("| Balcão | Emprestar e devolver. | principal | Tem as regras próprias. |");
    expect(texto).toContain("| Circulação | Balcão | Exemplares e empréstimos | O título da obra | RN-01, RN-07 |");
    expect(texto).toContain(
      [
        "```mermaid", "flowchart LR", '  Circulacao["Circulação"]', '  Acervo["Acervo"]', '  Avisos["Avisos"]', '  Secretaria["Secretaria (sistema externo)"]:::externo',
        '  Acervo -->|"Cliente e fornecedor, Serviço de host aberto"| Circulacao', '  Circulacao -.->|"Linguagem publicada"| Avisos',
        '  Secretaria -->|"Camada anticorrupção"| Circulacao', "  classDef externo stroke-dasharray:4 4", "```",
      ].join("\n"),
    );
    expect(texto).toContain("| Acervo | Circulação | título da obra | pergunta | cliente e fornecedor | serviço de host aberto | A tela mostra o título. |");
    expect(texto).toContain("- **Secretaria**: Diz se a matrícula está ativa.");
    expect(texto).toContain("| Exemplar | Circulação | A cópia física. | `Exemplar` | livro, volume |");
    expect(texto).toContain(
      [
        "### Exemplar (Circulação)", "", "```mermaid", "stateDiagram-v2", "  direction LR", '  state "Disponível" as Disponivel', '  state "Em empréstimo" as Em_emprestimo',
        '  state "Baixado" as Baixado', "  [*] --> Disponivel : cadastrar", "  Disponivel --> Em_emprestimo : emprestar [sem multa] (RN-01)",
        "  Em_emprestimo --> Disponivel : devolver", "  Disponivel --> Baixado : dar baixa (RN-07)", "  Baixado --> [*]", "```",
      ].join("\n"),
    );
    expect(texto).not.toContain("Falta no VargasCode IACASE");
  });

  test("classes.md: por contexto, cada classe com o agregado ao lado da raiz, o diagrama e as cópias de identificador", () => {
    const texto = gerado(completo(), CLASSES);
    expect(texto).toContain("## Circulação\n\n| Classe | Categoria | Agregado |\n|---|---|---|\n| `Aluno` | aggregate root | `Aluno` |\n| `Emprestimo` | entity | `Aluno` |\n| `Exemplar` | aggregate root | `Exemplar` |");
    expect(texto).toContain("  class Aluno {\n    <<aggregate root>>\n    -id: String\n    +tomarEmprestado(exemplarId: String) Emprestimo\n  }");
    // Dentro do agregado, a seta cheia vai da raiz para a parte. Até a raiz de outro agregado, ela é tracejada e sai de quem guarda o id.
    expect(texto).toContain('  Aluno "1" --> "0..*" Emprestimo\n  Emprestimo "*" ..> "1" Exemplar\n```');
    expect(texto).toContain("Identificadores de outro agregado deste contexto, com a seta tracejada no diagrama e chave estrangeira no banco:\n\n- `Emprestimo.exemplarId` guarda o `id` de `Exemplar`\n\n");
    expect(texto).toContain("Identificadores de outro contexto, sem linha no diagrama e sem chave estrangeira no banco:\n\n- `Exemplar.obraId` guarda o `id` de `Obra` (Acervo)");
    expect(texto.match(/^- .*guarda o `id`.*$/gm)).toHaveLength(2);
    expect(texto).toContain("Sem classe no diagrama: Avisos.");
    expect(texto).not.toContain("Falta no VargasCode IACASE");
  });

  test("o cliente e quem usa vêm do cadastro do projeto, como no documento que o IACASE exporta", () => {
    const raiz = raizCom({ [JSON_DO_CASE]: { ...completo(), client: "Biblioteca Central", team: ["Bibliotecária", " ", "Aluno"] }, "AGENTS.md": AGENTS });
    gerarSpecs(raiz);
    expect(ler(raiz, REQUISITOS)).toContain("**Cliente**: Biblioteca Central\n\n**Quem usa**: Bibliotecária, Aluno");
    expect(ler(raiz, "AGENTS.md")).toContain("- **Cliente**: Biblioteca Central\n- **Quem usa**: Bibliotecária, Aluno");
  });

  test("o relatório tem o nome do requisito como título, como no IACASE, mesmo sem conceito", () => {
    const projeto = mudar(completo(), ({ requirementsDoc }) => {
      const [relatorio] = requirementsDoc.functionalCategories[1].requirements;
      delete relatorio.subConcept;
      relatorio.name = "Multas do semestre";
    });
    expect(gerado(projeto, REQUISITOS)).toMatch(/### Relatórios\n\n#### Multas do semestre\n\n\| Requisito .*\*\*Campos de Multas do semestre\*\*/s);
  });

  test("a regra que só um relatório cita é do contexto do relatório, mesmo antes de haver caso de uso", () => {
    const projeto = mudar(completo(), ({ requirementsDoc, domainModel }) => {
      requirementsDoc.businessRules = [...(requirementsDoc.businessRules ?? []), { id: "RN-90", statement: "O mês fecha no dia 25." }];
      requirementsDoc.functionalCategories[1].requirements.push({ id: "RF90", name: "Caixa do mês", actor: "Diretor", purpose: "Ver o caixa.", reportKey: "r90", context: "Financeiro", businessRuleIds: ["RN-90"] });
      domainModel.contexts.push({ id: "x90", name: "Financeiro" });
    });
    const dominio = gerado(projeto, "docs/dominio.md");
    expect(dominio).toMatch(/Financeiro[^\n]*RN-90/);
  });

  test("o contexto com nome que o esqueleto já usa ganha um aviso, porque o npm run novo:modulo o recusaria", () => {
    const raiz = raizCom({ [JSON_DO_CASE]: mudar(completo(), ({ domainModel }) => domainModel.contexts.push({ id: "x9", name: "Auditoria" })) });
    expect(gerarSpecs(raiz).avisos).toContainEqual(expect.stringMatching(/o contexto Auditoria não pode virar módulo: "auditoria" já é usado pelo esqueleto/));
  });

  test("classes.md: a seta cheia sai da raiz mesmo quando a linha foi traçada ao contrário, e só existe dentro do agregado", () => {
    const texto = gerado(
      mudar(completo(), ({ classDiagram }) => {
        classDiagram.nodes.push(
          classe("n6", "Multa", { context: "Circulação", category: "entity", aggregateId: "n1" }),
          classe("n7", "Reserva", { context: "Circulação", category: "aggregate root", attributes: [atributo("id"), atributo("exemplarAtribuidoId"), atributo("situacao")] }),
        );
        classDiagram.edges.push(
          { id: "l5", sourceNodeId: "n6", targetNodeId: "n1", type: "association", sourceMultiplicity: "*", targetMultiplicity: "1" },
          { id: "l6", sourceNodeId: "n7", targetNodeId: "n1", type: "association" },
          { id: "l7", sourceNodeId: "n7", targetNodeId: "n3", type: "reference" },
        );
      }),
      CLASSES,
    );
    expect(texto).toContain('  Multa "*" <-- "1" Aluno\n  Reserva -- Aluno\n  Reserva ..> Exemplar\n```');
    expect(texto).toContain("- `Reserva.exemplarAtribuidoId` guarda o `id` de `Exemplar`\n");
  });

  test("classes.md: o id que leva o nome do papel, e não o da classe, também aparece", () => {
    const texto = gerado(
      mudar(completo(), ({ classDiagram }) => {
        classDiagram.nodes.push(
          classe("n7", "Reserva", { context: "Circulação", category: "aggregate root", attributes: [atributo("id"), atributo("copiaSeparadaId"), atributo("reservaAnteriorId")] }),
        );
        classDiagram.edges.push(
          { id: "l6", sourceNodeId: "n7", targetNodeId: "n3", type: "reference", targetRole: "cópia separada" },
          { id: "l7", sourceNodeId: "n7", targetNodeId: "n7", type: "reference", targetRole: "reservaAnterior" },
        );
      }),
      CLASSES,
    );
    expect(texto).toContain("- `Reserva.copiaSeparadaId` guarda o `id` de `Exemplar`\n- `Reserva.reservaAnteriorId` guarda o `id` de `Reserva`\n");
  });

  test("classes.md: o id com o nome abreviado da classe, ou com o papel depois dele, também aparece", () => {
    const texto = gerado(
      mudar(completo(), ({ classDiagram }) => {
        classDiagram.nodes.push(
          classe("n8", "OrdemDeServico", { context: "Circulação", category: "aggregate root", attributes: [atributo("id"), atributo("ordemDaGarantiaId"), atributo("obraDaGarantiaId")] }),
        );
        classDiagram.edges.push({ id: "l8", sourceNodeId: "n8", targetNodeId: "n8", type: "reference" });
      }),
      CLASSES,
    );
    expect(texto).toContain("- `OrdemDeServico.ordemDaGarantiaId` guarda o `id` de `OrdemDeServico`\n");
    expect(texto).toContain("- `OrdemDeServico.obraDaGarantiaId` guarda o `id` de `Obra` (Acervo)");
  });

  test("classes.md: no modelo conceitual, nenhuma linha tem seta", () => {
    const texto = gerado(mudar(completo(), ({ classDiagram }) => (classDiagram.isConceptual = true)), CLASSES);
    expect(texto).toContain('  Aluno "1" -- "0..*" Emprestimo\n  Emprestimo "*" -- "1" Exemplar\n```');
    expect(texto).not.toContain("guarda o `id`");
  });

  test("classes.md: só a entidade precisa de agregado; o objeto de valor pode servir a mais de um", () => {
    const texto = gerado(
      mudar(completo(), ({ classDiagram }) => {
        classDiagram.nodes.push(
          classe("n6", "Dinheiro", { context: "Circulação", category: "value object" }),
          classe("n7", "Multa", { context: "Circulação", category: "entity" }),
          classe("n8", "Reserva", { context: "Circulação" }),
        );
      }),
      CLASSES,
    );
    expect(texto).toContain("| `Dinheiro` | value object | — |");
    expect(texto).toContain("*Falta no VargasCode IACASE: a categoria de `Reserva` e o agregado de `Multa` (atividade 08).*");
    expect(texto).toContain("Objeto de valor sem agregado, como `Dinheiro`, serve a mais de um.");
  });

  test("AGENTS.md: a visão, com quem cada módulo fala e o glossário; o resto do arquivo fica como estava", () => {
    const texto = gerado(completo(), "AGENTS.md");
    expect(texto).toContain("- **Sistema**: Biblioteca\n- **Para que serve**: Emprestar e devolver exemplares.\n- **Cliente**: A biblioteca da universidade.\n- **Quem usa**: Alunos e bibliotecária.");
    expect(texto).toContain("| `circulacao` (Circulação) | Exemplares e empréstimos | `acervo`: título da obra<br>Secretaria (sistema externo): situação da matrícula | `avisos`: ExemplarDevolvido v1 |");
    expect(texto).toContain("| `acervo` (Acervo) | Obras | — | — |");
    expect(texto).toContain("| Exemplar | `circulacao` | `Exemplar` | livro, volume |");
    expect(texto).toMatch(/^# AGENTS\.md\n\n## Visão do sistema\n\n<!-- \[specs:visao:inicio\] Gerado pelo comando npm run specs, a partir de docs\/case\/BIB-Projeto\.json\./);
    expect(texto).toMatch(/<!-- \[specs:glossario:fim\] -->\n\n## Regras\n\nAs nossas\.\n$/);
  });

  test("o módulo do contexto que mudou de nome é o da pasta que já existe", () => {
    const raiz = raizCom({ [JSON_DO_CASE]: completo(), "AGENTS.md": AGENTS, "packages/modules/circulacao/module.ts": "" });
    gerarSpecs(raiz);
    escrever(raiz, JSON_DO_CASE, JSON.stringify(completo()).replaceAll('"Circulação"', '"Balcão"'));
    gerarSpecs(raiz);
    expect(ler(raiz, "AGENTS.md")).toContain("| `circulacao` (Balcão) |");
    expect(conferirDocumentos(raiz)).toEqual([]);
  });

  test("o modelo conceitual fica no fim do dominio.md, sem atributo nem seta, e não entra no classes.md", () => {
    const comConceitual = (como = () => {}) =>
      mudar(completo(), (projeto) => {
        projeto.conceptualModel = {
          isConceptual: true,
          nodes: [classe("k1", "Aluno"), { ...classe("k2", "Reserva"), context: "Circulação" }],
          edges: [{ id: "kl", sourceNodeId: "k1", targetNodeId: "k2", type: "association", sourceMultiplicity: "1", targetMultiplicity: "*" }],
        };
        como(projeto);
      });
    const dominio = gerado(comConceitual(), DOMINIO);
    expect(dominio).toContain("## 6. Modelo conceitual\n\nO primeiro desenho do domínio");
    expect(dominio).toContain("O que vale para o código é o `docs/analise/classes.md`");
    expect(dominio).toContain('  class Aluno\n  class Reserva\n  Aluno "1" -- "*" Reserva\n```');
    expect(gerado(comConceitual(), CLASSES)).toBe(gerado(completo(), CLASSES));
    const soConceitual = comConceitual((projeto) => (projeto.classDiagram = { nodes: [], edges: [] }));
    expect(gerado(soConceitual, DOMINIO)).not.toContain("O que vale para o código");
    expect(gerado(soConceitual, CLASSES)).toContain("*Falta no VargasCode IACASE: as classes (atividade 08).*");
    // Sem nenhum dos dois, falta o primeiro. Com as classes prontas, ele não faz falta.
    expect(gerado(mudar(completo(), (projeto) => (projeto.classDiagram = { nodes: [], edges: [] })), DOMINIO)).toContain("*Falta no VargasCode IACASE: o modelo conceitual (atividade 02).*");
    expect(gerado(completo(), DOMINIO)).not.toContain("Modelo conceitual");
  });

  test("modelo conceitual, linha que atravessa contextos e classe ainda sem contexto", () => {
    const comLinhas = mudar(completo(), ({ classDiagram }) => {
      classDiagram.nodes.push(classe("n5", "Fornecedor"));
      classDiagram.edges.push({ id: "l2", sourceNodeId: "n3", targetNodeId: "n4", type: "association" }, { id: "l3", sourceNodeId: "n5", targetNodeId: "n4", type: "association" });
    });
    const texto = gerado(comLinhas, CLASSES);
    expect(texto).toContain("troque cada uma pela cópia do identificador:\n\n- de `Exemplar` para `Obra` (Acervo)");
    expect(texto).toContain("## Classes sem contexto\n\n*Falta no VargasCode IACASE: a que contexto, categoria e agregado cada uma destas classes pertence (atividade 08).*");
    expect(texto).toContain("Linhas que ficam fora do desenho até as duas classes terem contexto:\n\n- de `Fornecedor` para `Obra` (Acervo)");
    const conceitual = gerado(mudar(completo(), ({ classDiagram }) => (classDiagram.isConceptual = true)), CLASSES);
    expect(conceitual).toContain("O diagrama ainda é o modelo conceitual");
    expect(conceitual).not.toMatch(/Falta no VargasCode IACASE|\| Categoria \|/);
    const conceitualComLinhas = gerado({ ...comLinhas, classDiagram: { ...comLinhas.classDiagram, isConceptual: true } }, CLASSES);
    expect(conceitualComLinhas).toContain("Linhas para outros contextos. Na atividade 08, cada uma dá lugar à cópia do identificador:\n\n- de `Exemplar` para `Obra` (Acervo)");
    expect(conceitualComLinhas).not.toContain("troque cada uma");
    expect(conceitual).not.toMatch(/-id: String|tomarEmprestado|guarda o `id`/);
  });
});

describe("o texto do IACASE não quebra o Markdown nem o Mermaid", () => {
  test("barra vertical, quebra de linha e marca de HTML numa célula", () => {
    const projeto = mudar(completo(), ({ domainModel, requirementsDoc }) => {
      domainModel.glossary[0].meaning = "A cópia | física.\nTem <dono> e custa < 100.";
      domainModel.glossary[0].codeName = "Exemplar`|";
      requirementsDoc.generalVision = "# Título\n\n```\n- item";
    });
    expect(gerado(projeto, DOMINIO)).toContain("| Exemplar | Circulação | A cópia \\| física.<br>Tem \\<dono> e custa < 100. | `Exemplar'\\|` | livro, volume |");
    expect(gerado(projeto, REQUISITOS)).toContain("\n\n\\# Título\n\n\\```\n\n- item\n\n**Cliente**");
  });

  test("aspas, dois-pontos, ponto e vírgula, palavra do Mermaid e dois nomes que ficam iguais sem o acento", () => {
    const projeto = mudar(completo(), ({ domainModel, classDiagram }) => {
      domainModel.contexts[2].name = 'Avisos "novos"';
      domainModel.externalSystems[0].name = "Acervo";
      const [maquina] = domainModel.stateMachines;
      maquina.states = [{ id: "a", name: "End" }, { id: "b", name: "Em-trânsito" }, { id: "c", name: "Em trânsito" }];
      maquina.transitions = [{ id: "t", from: "a", to: "b", event: "enviar", condition: 'peso: < 3; "ok" #1' }, { id: "u", from: "b", to: "c", event: "" }, { id: "v", from: "a", to: "apagado", event: "x" }];
      classDiagram.nodes[3].label = "Obra do acervo";
      classDiagram.nodes[3].attributes = [atributo("autores", "List<Autor>")];
    });
    const dominio = gerado(projeto, DOMINIO);
    expect(dominio).toContain('  Avisos_novos["Avisos #34;novos#34;"]');
    expect(dominio).toContain('  Acervo_2["Acervo (sistema externo)"]:::externo');
    expect(dominio).toContain('  Acervo_2 -->|"Camada anticorrupção"| Circulacao');
    expect(dominio).toContain('  state "End" as n_End\n  state "Em-trânsito" as Em_transito\n  state "Em trânsito" as Em_transito_2\n  n_End --> Em_transito : enviar [peso#58; #60; 3#59; #34;ok#34; #35;1]\n  Em_transito --> Em_transito_2\n  Em_transito_2 --> [*]\n```');
    expect(gerado(projeto, CLASSES)).toContain('  class Obra_do_acervo["Obra do acervo"] {\n    <<aggregate root>>\n    -autores: List~Autor~\n  }');
  });
});

describe("o que ainda falta no IACASE", () => {
  test("projeto sem Modelo de Domínio: sai o que o JSON diz, e cada parte que falta traz a atividade", () => {
    const raiz = raizCom({ [JSON_DO_CASE]: antigo(), "AGENTS.md": AGENTS });
    expect(gerarSpecs(raiz).avisos.filter((aviso) => !aviso.includes("RN-07"))).toEqual([]);
    const dominio = ler(raiz, DOMINIO);
    expect(dominio).toContain("*Falta no VargasCode IACASE: os subdomínios (atividade 05).*");
    expect(dominio).toContain("| Circulação | — | Empréstimo | — | RN-01 |\n| Acervo | — | Obra | — | — |");
    expect(dominio).toContain("*Falta no VargasCode IACASE: o que possui e o que não possui cada contexto (atividade 05).*");
    expect(dominio).toContain("*Falta no VargasCode IACASE: as ligações entre os contextos (atividade 05).*");
    expect(dominio).toContain("*Falta no VargasCode IACASE: os termos da linguagem ubíqua (atividade 05).*");
    expect(ler(raiz, REQUISITOS)).toContain("| `RF13` Incluir Empréstimo |");
    expect(ler(raiz, CLASSES)).toContain("## Classes sem contexto");
    expect(ler(raiz, "AGENTS.md")).toContain("| `circulacao` (Circulação) | Empréstimo | — | — |");
    expect(ler(raiz, "AGENTS.md")).toContain("[completar no VargasCode IACASE: os termos da linguagem ubíqua. Atividade 05.]");
    expect(oQueFaltaNoAgentsMd(raiz)).toMatch(/1 parte por completar.*npm run specs/);
    expect(conferirDocumentos(raiz)).toEqual([]);
  });

  test("projeto só com o Documento de Requisitos, como na atividade 03, já gera os documentos", () => {
    const { requirementsDoc } = completo();
    const raiz = raizCom({ [JSON_DO_CASE]: { name: "Biblioteca", requirementsDoc, useCases: [] }, "AGENTS.md": AGENTS });
    expect(gerarSpecs(raiz)).toEqual({ lidos: [JSON_DO_CASE], escritas: [], documentos: ["AGENTS.md", ...GERADOS], avisos: [], deFora: 0 });
    expect(ler(raiz, DOMINIO)).toContain("*Falta no VargasCode IACASE: os contextos delimitados (atividade 05).*");
    expect(ler(raiz, CLASSES)).toContain("*Falta no VargasCode IACASE: as classes (atividade 08).*");
    expect(oQueFaltaNoAgentsMd(raiz)).toMatch(/2 partes por completar/);
    expect(conferirCriterios(raiz).falhas).toEqual([]);
  });

  test("a regra digitada no campo antigo entra na tabela, e o resto do campo vira observação do requisito", () => {
    const projeto = mudar(antigo(), ({ requirementsDoc }) => {
      delete requirementsDoc.businessRules;
      requirementsDoc.functionalCategories[0].requirements[0] = { id: "RF13", name: "Emprestar", subConcept: "Empréstimo", nonFunctionalNotes: "RN-02 — no máximo 3 empréstimos.\n• Funciona sem internet" };
    });
    const texto = gerado(projeto, REQUISITOS);
    expect(texto).toContain("| `RF13` Emprestar | — | — | RN-02 | — |\n\n- `RF13`: Funciona sem internet");
    expect(texto).toContain("| `RN-02` | no máximo 3 empréstimos. | — | RF13 |");
  });
});

describe("descricao.md", () => {
  test("traz para que o sistema serve, o texto do cliente e as perguntas, com a que ainda está sem resposta", () => {
    const texto = gerado(
      mudar(completo(), (projeto) => {
        projeto.systemDescription = {
          text: "A biblioteca empresta livros.\n\nO balcão fecha às 21h.",
          questions: [
            { id: "q1", question: "Quantos livros por aluno?", answer: "Três.", answeredBy: "Chefe do balcão" },
            { id: "q2", question: "O professor paga multa?" },
            { id: "q3", question: " " },
          ],
        };
      }),
      DESCRICAO,
    );
    expect(texto).toContain("## 1. Para que serve\n\nEmprestar e devolver exemplares.\n");
    expect(texto).toContain("## 2. O que o cliente contou\n\nA biblioteca empresta livros.\n\nO balcão fecha às 21h.\n");
    expect(texto).toContain("| Quantos livros por aluno? | Três. | Chefe do balcão |\n| O professor paga multa? | ainda sem resposta | — |\n");
  });

  test("sem a descrição, diz o que falta e em que atividade ela se faz", () => {
    expect(gerado(completo(), DESCRICAO)).toContain("*Falta no VargasCode IACASE: a descrição do sistema (atividade 01).*");
  });
});

describe("arquivo escrito à mão", () => {
  test("nunca é sobrescrito: o comando avisa, diz o que fazer e escreve os outros", () => {
    const raiz = raizCom({ [JSON_DO_CASE]: completo(), [DOMINIO]: "# O meu modelo\n" });
    const { documentos, avisos } = gerarSpecs(raiz);
    expect(documentos).toEqual([CLASSES, DESCRICAO, REQUISITOS]);
    expect(ler(raiz, DOMINIO)).toBe("# O meu modelo\n");
    expect(avisos).toContainEqual(expect.stringMatching(/docs\/dominio\.md não foi gerado do IACASE.*Modelo de Domínio.*apague o arquivo e rode o comando de novo/));
    expect(conferirDocumentos(raiz)).toEqual([]);
    // O npm run verificar não recusa, mas também não se cala: a marca pode ter sumido sem querer.
    expect(conferirCriterios(raiz).avisos).toContainEqual(expect.stringMatching(/docs\/dominio\.md não foi gerado do IACASE/));
  });

  test("AGENTS.md sem as marcas fica como está, com o aviso das linhas a pôr; com uma marca só, é falha", () => {
    const meu = "# AGENTS.md\n\n## Módulos\n\n| `circulacao` | tudo |\n";
    const raiz = raizCom({ [JSON_DO_CASE]: completo(), "AGENTS.md": meu });
    expect(gerarSpecs(raiz).avisos).toContainEqual(expect.stringMatching(/AGENTS\.md faltam as marcas.*a visão do sistema, os módulos e o glossário.*<!-- \[specs:modulos:inicio\] -->\n {2}<!-- \[specs:modulos:fim\] -->/s));
    expect(ler(raiz, "AGENTS.md")).toBe(meu);
    expect(conferirDocumentos(raiz)).toEqual([]);
    escrever(raiz, "AGENTS.md", AGENTS.replace("<!-- [specs:modulos:fim] -->\n", ""));
    expect(gerarSpecs(raiz).documentos).toEqual(["AGENTS.md"]);
    expect(conferirDocumentos(raiz)).toEqual([expect.stringMatching(/faltam as marcas de onde entram os módulos,/)]);
  });
});

describe("a conferência", () => {
  test("arquivo gerado que alguém editou é falha, com a linha e o que rodar; o AGENTS.md se edita fora das marcas", () => {
    const raiz = raizCom({ [JSON_DO_CASE]: completo(), "AGENTS.md": AGENTS });
    gerarSpecs(raiz);
    escrever(raiz, "AGENTS.md", ler(raiz, "AGENTS.md").replace("As nossas.", "Outras."));
    expect(conferirDocumentos(raiz)).toEqual([]);
    escrever(raiz, DOMINIO, ler(raiz, DOMINIO).replace("A cópia física.", "O livro."));
    escrever(raiz, "AGENTS.md", ler(raiz, "AGENTS.md").replace("| Obras |", "| Livros |"));
    const falhas = [
      expect.stringMatching(/^docs\/dominio\.md, linha \d+: não é o que está em docs\/case\/BIB-Projeto\.json\. O arquivo não se edita: .*VargasCode IACASE.*npm run specs/),
      expect.stringMatching(/^AGENTS\.md, linha \d+: .*O trecho entre as marcas \[specs:…\] não se edita/),
    ];
    expect(conferirDocumentos(raiz)).toEqual(falhas);
    expect(conferirCriterios(raiz).falhas).toEqual(falhas);
    expect(gerarSpecs(raiz).documentos).toEqual(["AGENTS.md", DOMINIO]);
    expect(ler(raiz, "AGENTS.md")).toContain("Outras.");
    expect(conferirDocumentos(raiz)).toEqual([]);
  });

  test("mudou no IACASE e ninguém gerou de novo, ou o arquivo ainda não existe", () => {
    const raiz = raizCom({ [JSON_DO_CASE]: completo() });
    expect(conferirDocumentos(raiz)).toEqual([DESCRICAO, REQUISITOS, DOMINIO, CLASSES].map((caminho) => `${caminho} ainda não foi gerado. Rode npm run specs.`));
    gerarSpecs(raiz);
    escrever(raiz, JSON_DO_CASE, mudar(completo(), ({ classDiagram }) => (classDiagram.nodes[3].label = "Titulo")));
    expect(conferirDocumentos(raiz)).toEqual([expect.stringMatching(/^docs\/analise\/classes\.md, linha/)]);
  });

  test("gerar de novo não muda nada, também num arquivo que o Git trouxe com CRLF", () => {
    const raiz = raizCom({ [JSON_DO_CASE]: completo(), "AGENTS.md": AGENTS });
    gerarSpecs(raiz);
    for (const caminho of ["AGENTS.md", ...GERADOS]) escrever(raiz, caminho, ler(raiz, caminho).replaceAll("\n", "\r\n"));
    expect(conferirDocumentos(raiz)).toEqual([]);
    expect(gerarSpecs(raiz).documentos).toEqual([]);
    escrever(raiz, JSON_DO_CASE, { ...completo(), name: "Outra" });
    expect(gerarSpecs(raiz).documentos).toEqual(["AGENTS.md", ...GERADOS]);
    for (const caminho of ["AGENTS.md", ...GERADOS]) expect(ler(raiz, caminho).replaceAll("\r\n", "")).not.toContain("\n");
  });

  test("ou sai tudo, ou nada: um erro numa spec não deixa documento escrito", () => {
    const raiz = raizCom({ [JSON_DO_CASE]: completo(), "specs/001-circulacao/spec.md": "# Minha spec\n", "AGENTS.md": AGENTS });
    expect(() => gerarSpecs(raiz)).toThrow(/não foi gerada/);
    expect(GERADOS.filter((caminho) => existsSync(join(raiz, caminho)))).toEqual([]);
    expect(ler(raiz, "AGENTS.md")).toBe(AGENTS);
    expect(conferirDocumentos(raiz)).toEqual([]);
    expect(conferirSpecs(raiz)).toHaveLength(1);
  });
});

describe("de que projeto os documentos saem", () => {
  const exemplo = () => mudar(antigo(), (projeto) => Object.assign(projeto, { name: "Exemplo", useCases: [casoDeUso({ context: "Acervo" })] }));

  test("do exemplo só enquanto não há o do aluno", () => {
    const raiz = raizCom({ [EXEMPLO]: exemplo(), "AGENTS.md": AGENTS });
    gerarSpecs(raiz);
    expect(ler(raiz, REQUISITOS)).toContain("# Requisitos: Exemplo\n");
    expect(oQueFaltaNoAgentsMd(raiz)).toMatch(/ainda são os do exemplo.*npm run specs/);
    escrever(raiz, JSON_DO_CASE, completo());
    expect(conferirDocumentos(raiz)).toHaveLength(GERADOS.length + 1);
    gerarSpecs(raiz);
    for (const caminho of GERADOS) expect(ler(raiz, caminho)).toMatch(/^# .*: Biblioteca\n/);
    expect(ler(raiz, "AGENTS.md")).not.toContain("exemplo-acervo");
    expect(oQueFaltaNoAgentsMd(raiz)).toBeNull();
    expect(conferirDocumentos(raiz)).toEqual([]);
  });

  test("com dois do aluno, as specs saem e os documentos não: o comando não escolhe por ele", () => {
    const raiz = raizCom({ [JSON_DO_CASE]: completo(), "docs/case/outro.json": { ...completo(), useCases: [casoDeUso({ context: "Acervo" })] }, "AGENTS.md": AGENTS });
    const { escritas, documentos, avisos } = gerarSpecs(raiz);
    expect([escritas.length, documentos]).toEqual([2, []]);
    const esperado = expect.stringMatching(/mais de um projeto em docs\/case\/: docs\/case\/BIB-Projeto\.json e docs\/case\/outro\.json.*Deixe lá só o do seu projeto/);
    expect(avisos).toContainEqual(esperado);
    expect(conferirDocumentos(raiz)).toEqual([esperado]);
  });

  /** O que o npm run remover:exemplo faz com o IACASE e a spec dele. */
  const tirarExemplo = (raiz) => {
    rmSync(join(raiz, EXEMPLO));
    rmSync(join(raiz, "specs/001-acervo"), { recursive: true });
  };

  test("sem o exemplo e sem o do aluno, eles dizem o que falta fazer, e a conferência passa", () => {
    const raiz = raizCom({ [EXEMPLO]: exemplo(), "AGENTS.md": AGENTS });
    gerarSpecs(raiz);
    tirarExemplo(raiz);
    expect(conferirDocumentos(raiz)).toEqual([DESCRICAO, REQUISITOS, DOMINIO, CLASSES, "AGENTS.md"].map((caminho) => expect.stringMatching(new RegExp(`^${caminho}, linha \\d+: saiu de um projeto do IACASE que não está mais`))));
    expect(gerarDocumentos(raiz)).toEqual({ criados: [], editados: [DESCRICAO, REQUISITOS, DOMINIO, CLASSES, "AGENTS.md"], avisos: [] });
    expect(ler(raiz, DOMINIO)).toMatch(/^# Modelo de domínio\n\n<!-- Gerado pelo comando npm run specs\.\n[\s\S]*escreva o Modelo de Domínio \(atividade 05\)/);
    expect(oQueFaltaNoAgentsMd(raiz)).toMatch(/3 partes por completar/);
    expect(conferirCriterios(raiz).falhas).toEqual([]);
    // E o projeto do aluno entra no lugar, sem apagar nada à mão.
    escrever(raiz, JSON_DO_CASE, completo());
    gerarSpecs(raiz);
    expect(ler(raiz, DOMINIO)).toContain("| Exemplar | Circulação |");
    expect(conferirCriterios(raiz).falhas).toEqual([]);
  });

  test("sem o exemplo e com o do aluno que ainda não tinha sido gerado, eles passam a ser os dele", () => {
    const raiz = raizCom({ [EXEMPLO]: exemplo(), "AGENTS.md": AGENTS });
    gerarSpecs(raiz);
    escrever(raiz, JSON_DO_CASE, completo());
    tirarExemplo(raiz);
    expect(gerarDocumentos(raiz).editados).toHaveLength(GERADOS.length + 1);
    expect(ler(raiz, "AGENTS.md")).toContain("- **Sistema**: Biblioteca\n");
    expect(conferirDocumentos(raiz)).toEqual([]);
  });

  test("sem projeto nenhum, arquivo escrito à mão e arquivo que não existe não são falha", () => {
    expect(conferirDocumentos(raizCom({ [DOMINIO]: "# Meu\n", "AGENTS.md": "# Regras\n" }))).toEqual([]);
  });
});
