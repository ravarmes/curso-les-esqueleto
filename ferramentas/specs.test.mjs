import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, expect, test } from "vitest";
import { conferirCriterios } from "./criterios.mjs";
import { lerCriterios } from "./lib/criterios.mjs";
import { casosDeUso, conferirSpecs, gerarSpecs } from "./lib/specs.mjs";

const criterio = (number, origin, extra = {}) => ({ number, origin, given: "um aluno sem multa", when: "ela empresta", then: "grava", rules: "RN-01", ...extra });
const casoDeUso = (numero, extra = {}) => ({
  id: `DCU${numero}`,
  code: `UC${numero}`,
  name: "Emprestar exemplar",
  summary: "Registra a retirada.",
  primaryActor: "Bibliotecária",
  actors: ["Bibliotecária", "Aluno"],
  context: "Circulação",
  preConditions: ["O aluno tem matrícula ativa."],
  postConditions: ["O empréstimo é registrado."],
  mainFlow: [
    { stepNumber: 1, action: "Para cada exemplar:" },
    { stepNumber: 2, level: 1, action: "A bibliotecária lê o código." },
    { stepNumber: 3, action: "O sistema registra o empréstimo." },
  ],
  alternativeFlows: [{ id: "FA1", code: "2a", refStepNumber: 3, title: "Aluno com multa", steps: [{ stepNumber: 1, action: "O sistema recusa (RN-01)." }] }],
  linkedRequirementIds: ["RF13"],
  acceptanceCriteria: [criterio(1, "main"), criterio(2, "FA1", { given: "uma multa pendente", then: "recusa" })],
  ...extra,
});
const projetoDoCase = (useCases, extra = {}) =>
  JSON.stringify({
    id: "p1",
    name: "Biblioteca",
    requirementsDoc: {
      functionalCategories: [
        { requirements: [{ id: "RF13", nonFunctionalNotes: "RN-01 — aluno com multa não retira exemplar.\nRN-02 — no máximo 3 empréstimos." }, { id: "RF14", nonFunctionalNotes: "RN-01 (enunciado em Emprestar exemplar)" }] },
      ],
    },
    useCases,
    ...extra,
  });

const pastas = [];
afterEach(() => pastas.splice(0).forEach((p) => rmSync(p, { recursive: true, force: true })));
function projeto(arquivos) {
  const raiz = mkdtempSync(join(tmpdir(), "specs "));
  pastas.push(raiz);
  for (const [caminho, texto] of Object.entries(arquivos)) escrever(raiz, caminho, texto);
  return raiz;
}
function escrever(raiz, caminho, texto) {
  mkdirSync(dirname(join(raiz, caminho)), { recursive: true });
  writeFileSync(join(raiz, caminho), texto);
}
const JSON_DO_CASE = "docs/case/BIB-Projeto.json";
const SPEC = "specs/001-circulacao/spec.md";
const ler = (raiz, caminho = SPEC) => readFileSync(join(raiz, caminho), "utf8");
const implementada = (spec) => spec.replace("**Situação**: Especificada", "**Situação**: Implementada");

test("cada contexto vira uma pasta, com o caso de uso inteiro e os critérios com o número do IACASE", () => {
  const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03"), casoDeUso("07", { name: "Catalogar obra", context: "Acervo" })]) });
  const { escritas, avisos } = gerarSpecs(raiz);
  expect(escritas).toEqual([SPEC, "specs/002-acervo/spec.md"]);
  const spec = ler(raiz);
  expect(spec).toContain("# Especificação: Circulação\n");
  expect(spec).toContain("Não edite");
  expect(spec).toContain("### UC03 · Emprestar exemplar\n\n**Situação**: Especificada");
  expect(spec).toContain("**Ator**: Bibliotecária");
  expect(spec).toContain("**Requisitos**: RF13");
  expect(spec).toContain("1. Para cada exemplar:\n   - 1.1. A bibliotecária lê o código.\n2. O sistema registra o empréstimo.");
  expect(spec).toContain("- **2a. Aluno com multa**\n  - 2a.1. O sistema recusa (RN-01).");
  expect(spec).toContain("- **[3.1]** **Dado** um aluno sem multa, **quando** ela empresta, **então** grava (`RN-01`; fluxo principal).");
  expect(spec).toContain("- **[3.2]** **Dada** uma multa pendente, **quando** ela empresta, **então** recusa (`RN-01`; fluxo 2a).");
  expect(spec).toContain("- `RN-01`: aluno com multa não retira exemplar.");
  expect(spec).not.toContain("RN-02");
  expect(lerCriterios(spec)).toMatchObject({ erros: [], casos: [{ numero: 3, titulo: "Emprestar exemplar", situacao: "Especificada", criterios: [{ id: "3.1" }, { id: "3.2" }] }] });
  expect(avisos).toEqual([expect.stringMatching(/RN-02.*nenhum critério/)]);
});

test("gerar de novo não muda nada, e a situação marcada à mão fica", () => {
  const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03")]) });
  gerarSpecs(raiz);
  escrever(raiz, SPEC, implementada(ler(raiz)).replaceAll("\n", "\r\n"));
  expect(conferirSpecs(raiz)).toEqual([]);
  expect(gerarSpecs(raiz).escritas).toEqual([]);
  expect(ler(raiz)).toContain("**Situação**: Implementada");
});

test("mudou um critério de um caso de uso Implementada: ele volta a Especificada, e o comando diz quais testes conferir", () => {
  const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03")]) });
  gerarSpecs(raiz);
  escrever(raiz, SPEC, implementada(ler(raiz)));
  escrever(raiz, JSON_DO_CASE, projetoDoCase([casoDeUso("03", { acceptanceCriteria: [criterio(1, "main"), criterio(2, "FA1", { then: "recusa e mostra o valor" }), criterio(4, "rule")] })]));
  const { avisos } = gerarSpecs(raiz);
  expect(ler(raiz)).toContain("**Situação**: Especificada");
  expect(avisos).toContainEqual(expect.stringMatching(/UC03 voltou a Especificada.*\[3\.2\].*\[3\.4\]/));
  expect(avisos.join()).not.toContain("[3.1]");
});

test("o critério que saiu do IACASE devolve o caso de uso a Especificada, e o comando manda conferir o teste dele", () => {
  const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03")]) });
  gerarSpecs(raiz);
  escrever(raiz, SPEC, implementada(ler(raiz)));
  escrever(raiz, JSON_DO_CASE, projetoDoCase([casoDeUso("03", { alternativeFlows: [], acceptanceCriteria: [criterio(1, "main")] })]));
  const { avisos } = gerarSpecs(raiz);
  expect(ler(raiz)).toContain("**Situação**: Especificada");
  expect(avisos).toContainEqual(expect.stringMatching(/UC03 voltou a Especificada.*\[3\.2\] saiu do IACASE/));
});

test("a regra que mudou de enunciado devolve o caso de uso que a cita a Especificada, e só ele", () => {
  const comRegra = (statement) => projetoDoCase(
    [casoDeUso("03"), casoDeUso("04", { name: "Consultar exemplar", alternativeFlows: [], acceptanceCriteria: [criterio(1, "main", { rules: "RN-02" })] })],
    { requirementsDoc: { functionalCategories: [], businessRules: [{ id: "RN-01", statement, type: "Restrição" }, { id: "RN-02", statement: "Fica." }] } },
  );
  const raiz = projeto({ [JSON_DO_CASE]: comRegra("No máximo 3 empréstimos.") });
  gerarSpecs(raiz);
  escrever(raiz, SPEC, ler(raiz).replaceAll("**Situação**: Especificada", "**Situação**: Implementada").replaceAll("\n", "\r\n"));
  escrever(raiz, JSON_DO_CASE, comRegra("No máximo 5 empréstimos."));
  const { avisos } = gerarSpecs(raiz);
  expect([...ler(raiz).matchAll(/\*\*Situação\*\*: (\S+)/g)].map(([, situacao]) => situacao)).toEqual(["Especificada", "Implementada"]);
  expect(avisos).toEqual([expect.stringMatching(/UC03 voltou a Especificada.*RN-01 mudou.*\[3\.1\] e \[3\.2\]/)]);
});

test("mudou o passo de um fluxo: a situação fica, e o comando pede para conferir o código", () => {
  const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03")]) });
  gerarSpecs(raiz);
  escrever(raiz, SPEC, implementada(ler(raiz)));
  const caso = casoDeUso("03");
  caso.alternativeFlows[0].steps[0].action = "O sistema recusa e avisa a bibliotecária (RN-01).";
  escrever(raiz, JSON_DO_CASE, projetoDoCase([caso]));
  const { avisos } = gerarSpecs(raiz);
  expect(ler(raiz)).toContain("**Situação**: Implementada");
  expect(avisos).toContainEqual(expect.stringMatching(/UC03 continua Implementada.*fluxo/));
});

test("mudou uma condição ou a regra que um critério cita: a situação fica, e o comando pede para conferir o código", () => {
  const gerarDepoisDe = (mudanca) => {
    const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03")]) });
    gerarSpecs(raiz);
    escrever(raiz, SPEC, implementada(ler(raiz)).replaceAll("\n", "\r\n"));
    escrever(raiz, JSON_DO_CASE, projetoDoCase([casoDeUso("03", mudanca)]));
    const { avisos } = gerarSpecs(raiz);
    expect(ler(raiz)).toContain("**Situação**: Implementada");
    return avisos.filter((aviso) => aviso.includes("UC03 continua Implementada"));
  };
  expect(gerarDepoisDe({ postConditions: ["O exemplar fica com o aluno."] })).toEqual([expect.stringContaining("mudou no IACASE uma pré ou pós-condição.")]);
  expect(gerarDepoisDe({ preConditions: ["O aluno não tem multa."] })).toEqual([expect.stringContaining("mudou no IACASE uma pré ou pós-condição.")]);
  expect(gerarDepoisDe({ acceptanceCriteria: casoDeUso("03").acceptanceCriteria.map((c) => ({ ...c, rules: "RN-02" })) })).toEqual([expect.stringContaining("mudou no IACASE a regra que um critério cita.")]);
  expect(gerarDepoisDe({})).toEqual([]);
});

test("mudou só o resumo ou a letra do desvio: a situação fica, e não há o que conferir", () => {
  const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03")]) });
  gerarSpecs(raiz);
  escrever(raiz, SPEC, implementada(ler(raiz)));
  const caso = casoDeUso("03", { summary: "Outro texto." });
  caso.alternativeFlows[0].code = "2b";
  escrever(raiz, JSON_DO_CASE, projetoDoCase([caso]));
  expect(gerarSpecs(raiz).avisos.join()).not.toContain("UC03");
  expect(ler(raiz)).toContain("**Situação**: Implementada");
  expect(ler(raiz)).toContain("fluxo 2b");
});

test("spec editada à mão é falha, com a primeira linha que difere; também no npm run criterios", () => {
  const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03")]) });
  gerarSpecs(raiz);
  escrever(raiz, SPEC, ler(raiz).replace("então** recusa", "então** aceita"));
  expect(conferirSpecs(raiz)).toEqual([expect.stringMatching(/specs\/001-circulacao\/spec\.md, linha \d+.*VargasCode IACASE.*npm run specs/s)]);
  expect(conferirCriterios(raiz).falhas).toEqual(conferirSpecs(raiz));
  gerarSpecs(raiz);
  expect(conferirSpecs(raiz)).toEqual([]);
});

test("mudou no IACASE e ninguém gerou de novo é falha; sem nenhum JSON, não há o que conferir", () => {
  const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03")]) });
  expect(conferirSpecs(raiz)).toEqual([expect.stringMatching(/Circulação.*npm run specs/)]);
  expect(conferirSpecs(projeto({ "package.json": "{}" }))).toEqual([]);
  expect(conferirSpecs(projeto({ [JSON_DO_CASE]: projetoDoCase([]) }))).toEqual([]);
});

test("a pasta que o aluno renomeou continua sendo a do contexto, e a que sobrou é apontada", () => {
  const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03")]) });
  gerarSpecs(raiz);
  escrever(raiz, "specs/004-balcao/spec.md", ler(raiz));
  rmSync(join(raiz, "specs/001-circulacao"), { recursive: true });
  expect(gerarSpecs(raiz).escritas).toEqual([]);
  escrever(raiz, JSON_DO_CASE, projetoDoCase([casoDeUso("07", { context: "Acervo" })]));
  const { escritas, avisos } = gerarSpecs(raiz);
  expect(escritas).toEqual(["specs/005-acervo/spec.md"]);
  expect(avisos).toContainEqual(expect.stringMatching(/specs\/004-balcao.*nenhum contexto/));
});

test("caso de uso sem contexto, sem critério ou com critério incompleto fica de fora, com o motivo", () => {
  const raiz = projeto({
    [JSON_DO_CASE]: projetoDoCase([
      casoDeUso("03"),
      casoDeUso("04", { context: " " }),
      casoDeUso("05", { acceptanceCriteria: undefined }),
      casoDeUso("06", { acceptanceCriteria: [criterio(1, "main", { when: "" })] }),
      casoDeUso("08", { acceptanceCriteria: undefined, postConditions: ["[8.1] Dado a, quando b, então c."] }),
    ]),
  });
  const { avisos } = gerarSpecs(raiz);
  expect(avisos).toEqual([
    expect.stringMatching(/UC04.*ficou de fora.*contexto/),
    expect.stringMatching(/UC05.*ficou de fora.*critério/),
    expect.stringMatching(/UC06.*ficou de fora.*\[6\.1\].*"quando"/),
    expect.stringMatching(/UC08.*ficou de fora.*Pós-Condições.*Trazer/),
    expect.stringMatching(/RN-02/),
  ]);
  expect(lerCriterios(ler(raiz)).casos.map((c) => c.numero)).toEqual([3]);
});

test("fluxo sem critério e regra citada que o Documento de Requisitos não tem são avisos", () => {
  const { avisos } = gerarSpecs(projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03", { acceptanceCriteria: [criterio(1, "main", { rules: "RN-01, RN-09" })] })]) }));
  expect(avisos).toEqual([expect.stringMatching(/UC03.*fluxo 2a.*critério/), expect.stringMatching(/RN-09.*Documento de Requisitos/), expect.stringMatching(/RN-02/)]);
});

test("nada é escrito quando o arquivo não serve: sem JSON, JSON de outra coisa, número repetido ou o mesmo contexto em dois arquivos", () => {
  expect(() => gerarSpecs(projeto({ "package.json": "{}" }))).toThrow(/docs\/case.*clique em Abrir/s);
  expect(() => gerarSpecs(projeto({ [JSON_DO_CASE]: "{" }))).toThrow(/BIB-Projeto\.json/);
  expect(() => gerarSpecs(projeto({ [JSON_DO_CASE]: "{}" }))).toThrow(/não é um projeto do VargasCode IACASE/);
  expect(() => gerarSpecs(projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03"), casoDeUso("03", { name: "Outro" })]) }))).toThrow(/UC03.*duas vezes/);
  const dois = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03")]), "docs/case/antigo.json": projetoDoCase([casoDeUso("03")]) });
  expect(() => gerarSpecs(dois)).toThrow(/Circulação.*BIB-Projeto\.json.*antigo\.json/s);
  expect(existsSync(join(dois, "specs"))).toBe(false);
  expect(() => gerarSpecs(projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03"), casoDeUso("04", { context: "circulacao" })]) }))).toThrow(/"Circulação".*"circulacao"/);
});

test("o npm run novo:fatia recebe cada caso de uso com a spec, o módulo e a frase dos critérios, sem a regra nem o fluxo", () => {
  const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03")]), "specs/002-feita-a-mao/spec.md": "### UC09 · Outro\n" });
  gerarSpecs(raiz);
  expect(casosDeUso(raiz)).toEqual([
    {
      spec: "003",
      contexto: "Circulação",
      modulo: "circulacao",
      doExemplo: false,
      codigo: "UC03",
      nome: "Emprestar exemplar",
      fatia: "emprestar-exemplar",
      criterios: [
        { id: "3.1", frase: "dado um aluno sem multa, quando ela empresta, então grava" },
        { id: "3.2", frase: "dada uma multa pendente, quando ela empresta, então recusa" },
      ],
    },
  ]);
});

test("uma spec escrita à mão nunca é sobrescrita", () => {
  for (const minha of ["# Minha spec\n", "# Especificação: Circulação\n"]) {
    const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03")]), [SPEC]: minha });
    expect(() => gerarSpecs(raiz)).toThrow(/001-circulacao.*não foi gerada/s);
    expect(ler(raiz)).toBe(minha);
  }
});

const outroCaso = (extra = {}) => casoDeUso("04", { name: "Devolver exemplar", ...extra });
const vazio = criterio(3, "main", { given: "", when: "", then: "" });

test("o caso de uso que já está na spec nunca some dela por causa de um critério incompleto", () => {
  const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03")]) });
  gerarSpecs(raiz);
  escrever(raiz, SPEC, implementada(ler(raiz)));
  escrever(raiz, JSON_DO_CASE, projetoDoCase([casoDeUso("03", { acceptanceCriteria: [...casoDeUso("03").acceptanceCriteria, vazio] })]));
  expect(() => gerarSpecs(raiz)).toThrow(/UC03.*\[3\.3\] está incompleto.*"dado", "quando" e "então".*Nada foi alterado/s);
  expect(conferirSpecs(raiz)).toEqual([expect.stringMatching(/\[3\.3\] está incompleto/)]);
  expect(ler(raiz)).toContain("**Situação**: Implementada");
});

test("mudou o nome do contexto: a pasta, o número e a situação ficam", () => {
  const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03")]) });
  gerarSpecs(raiz);
  escrever(raiz, SPEC, implementada(ler(raiz)));
  escrever(raiz, JSON_DO_CASE, projetoDoCase([casoDeUso("03", { context: "Empréstimos" })]));
  const { escritas, avisos } = gerarSpecs(raiz);
  expect(escritas).toEqual([SPEC]);
  expect(ler(raiz)).toMatch(/# Especificação: Empréstimos\n[\s\S]*\*\*Situação\*\*: Implementada/);
  expect(avisos).toContainEqual(expect.stringMatching(/Circulação agora se chama Empréstimos.*specs\/001-circulacao/));
  // Um contexto novo com o nome antigo não toma a pasta.
  escrever(raiz, JSON_DO_CASE, projetoDoCase([casoDeUso("03", { context: "Empréstimos" }), outroCaso()]));
  expect(gerarSpecs(raiz).escritas).toEqual(["specs/002-circulacao/spec.md"]);
  expect(conferirSpecs(raiz)).toEqual([]);
});

test("o caso de uso que muda de contexto leva a situação, e o comando diz o que trocar nos testes", () => {
  const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03"), outroCaso()]) });
  gerarSpecs(raiz);
  escrever(raiz, SPEC, ler(raiz).replaceAll("**Situação**: Especificada", "**Situação**: Implementada"));
  escrever(raiz, JSON_DO_CASE, projetoDoCase([casoDeUso("03"), outroCaso({ context: "Devoluções" })]));
  const { avisos } = gerarSpecs(raiz);
  expect(ler(raiz, "specs/002-devolucoes/spec.md")).toContain("**Situação**: Implementada");
  expect(avisos).toContainEqual(expect.stringMatching(/UC04 mudou de specs\/001-circulacao para specs\/002-devolucoes.*spec 001.*spec 002/));
});

test("o caso de uso que saiu do IACASE é avisado: o arquivo pode ser antigo", () => {
  const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03"), outroCaso()]) });
  gerarSpecs(raiz);
  escrever(raiz, JSON_DO_CASE, projetoDoCase([casoDeUso("03")]));
  expect(gerarSpecs(raiz).avisos).toContainEqual(expect.stringMatching(/UC04.*não está mais no IACASE/));
});

test("dois projetos na pasta: o mesmo número num e noutro não se misturam, nem quando o arquivo muda de nome", () => {
  const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03")]), "docs/case/exemplo-acervo.json": projetoDoCase([casoDeUso("03", { name: "Catalogar obra", context: "Acervo" })]) });
  gerarSpecs(raiz);
  escrever(raiz, SPEC, implementada(ler(raiz)));
  rmSync(join(raiz, JSON_DO_CASE));
  escrever(raiz, "docs/case/BIB2.json", projetoDoCase([casoDeUso("03")]));
  gerarSpecs(raiz);
  expect(ler(raiz)).toContain("**Situação**: Implementada");
  expect(ler(raiz, "specs/002-acervo/spec.md")).toContain("**Situação**: Especificada");
  expect(casosDeUso(raiz).map(({ codigo, contexto, doExemplo }) => [codigo, contexto, doExemplo])).toEqual([["UC03", "Circulação", false], ["UC03", "Acervo", true]]);
});

test("espaço no fim da linha não é spec editada", () => {
  const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03")]) });
  gerarSpecs(raiz);
  escrever(raiz, SPEC, ler(raiz).replace(/ +$/gm, ""));
  expect(conferirSpecs(raiz)).toEqual([]);
});

test("critério antigo nas pós-condições é cobrado mesmo quando já há critério novo", () => {
  const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03", { postConditions: ["[3.1] Dado a, quando b, então c."] })]) });
  expect(gerarSpecs(raiz)).toMatchObject({ escritas: [], deFora: 1, avisos: [expect.stringMatching(/UC03.*Trazer para os Critérios de Aceite/)] });
});

test("critério que não diz o que verifica: o aviso é esse, e não o de fluxo sem critério", () => {
  const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03", { acceptanceCriteria: [criterio(1), criterio(2, "FA9")] })]) });
  expect(gerarSpecs(raiz).avisos.filter((aviso) => aviso.includes("UC03"))).toEqual([expect.stringMatching(/diga no IACASE o que \[3\.1\] e \[3\.2\] verificam/)]);
});

test("o texto do IACASE não quebra a spec: resumo com marca de Markdown e critério que cita outro", () => {
  for (const summary of ["## Resumo", "```", "[3.1] resumo", "- **[3.1]** x"]) {
    const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03", { summary, acceptanceCriteria: [criterio(1, "main"), criterio(2, "FA1", { given: "o mesmo aluno de [3.1]" })] })]) });
    gerarSpecs(raiz);
    expect(conferirCriterios(raiz).falhas).toEqual([]);
    // Com os colchetes, o teste do [3.2] contaria também para o [3.1].
    expect(casosDeUso(raiz)[0].criterios.map((c) => c.frase)).toEqual([expect.any(String), "dado o mesmo aluno de 3.1, quando ela empresta, então grava"]);
  }
});

test("a regra é reconhecida como a pessoa escreve", () => {
  const notas = "• RN-01 — aluno com multa não retira exemplar.\n- RN 02: no máximo 3 empréstimos.";
  const raiz = projeto({
    [JSON_DO_CASE]: projetoDoCase([casoDeUso("03", { acceptanceCriteria: [criterio(1, "main", { rules: "RN–01, 02" }), criterio(2, "FA1", { rules: "RNF-05" })] })], {
      requirementsDoc: { functionalCategories: [{ requirements: [{ id: "RF13", nonFunctionalNotes: notas }] }] },
    }),
  });
  expect(gerarSpecs(raiz).avisos).toEqual([]);
  expect(ler(raiz)).toContain("(`RN-01`, `RN-02`; fluxo principal)");
  expect(ler(raiz)).toContain("- `RN-02`: no máximo 3 empréstimos.");
});

test("dois fluxos com o mesmo código não se cobrem um ao outro", () => {
  const caso = casoDeUso("03");
  caso.alternativeFlows.push({ id: "FA2", code: "2a", refStepNumber: 3, title: "Limite atingido", steps: [{ stepNumber: 1, action: "O sistema recusa." }] });
  const { avisos } = gerarSpecs(projeto({ [JSON_DO_CASE]: projetoDoCase([caso]) }));
  expect(avisos.filter((aviso) => aviso.includes("ainda não tem critério"))).toEqual(["no UC03 (Emprestar exemplar), o fluxo 2a (Limite atingido) ainda não tem critério."]);
});

test("caso de uso sem passos no fluxo principal ganha um aviso", () => {
  const { avisos, escritas } = gerarSpecs(projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03", { mainFlow: [{ stepNumber: 1, action: " " }] })]) }));
  expect(escritas).toEqual([SPEC]);
  expect(avisos).toContain("no UC03 (Emprestar exemplar), o fluxo principal ainda não tem passos.");
});

test("o Dado concorda com o que vem depois e não se repete", () => {
  const dados = ["Dadas várias obras", "alguns alunos", "Dados vários alunos", "dados inválidos", "Dada uma obra"];
  const caso = casoDeUso("03", { acceptanceCriteria: dados.map((given, i) => criterio(i + 1, i === 0 ? "main" : "FA1", { given })) });
  const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([caso]) });
  gerarSpecs(raiz);
  expect([...ler(raiz).matchAll(/\]\*\* \*\*(Dad[oa]s?)\*\* ([^,]+),/g)].map(([, a, b]) => `${a} ${b}`)).toEqual(["Dadas várias obras", "Dados alguns alunos", "Dados vários alunos", "Dado dados inválidos", "Dada uma obra"]);
});

const EXEMPLO = "docs/case/exemplo-acervo.json";
const EXEMPLO_NA_SPEC = "specs/001-exemplo-acervo/spec.md";
const doExemplo = () => projetoDoCase([casoDeUso("01", { name: "Catalogar obra", context: "Acervo", acceptanceCriteria: [criterio(1, "main"), criterio(2, "FA1")] })]);
/** Como o esqueleto nasce: a spec do exemplo na pasta 001-exemplo-acervo. */
function comOExemplo(outros = {}) {
  const raiz = projeto({ [EXEMPLO]: doExemplo() });
  gerarSpecs(raiz);
  escrever(raiz, EXEMPLO_NA_SPEC, ler(raiz, "specs/001-acervo/spec.md"));
  rmSync(join(raiz, "specs/001-acervo"), { recursive: true });
  for (const [caminho, texto] of Object.entries(outros)) escrever(raiz, caminho, texto);
  return raiz;
}

test("o JSON do exemplo apagado à mão não entrega a pasta dele, que o remover:exemplo apaga, ao projeto do aluno", () => {
  for (const context of ["Circulação", "Acervo"]) {
    const raiz = comOExemplo({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("01", { context })]) });
    const antes = ler(raiz, EXEMPLO_NA_SPEC);
    rmSync(join(raiz, EXEMPLO));
    const { escritas, avisos } = gerarSpecs(raiz);
    expect(escritas).toEqual([context === "Acervo" ? "specs/002-acervo/spec.md" : "specs/002-circulacao/spec.md"]);
    expect(ler(raiz, EXEMPLO_NA_SPEC)).toBe(antes);
    expect(avisos.filter((aviso) => !aviso.includes("RN-02"))).toEqual([expect.stringMatching(/001-exemplo-acervo é do exemplo.*npm run remover:exemplo/)]);
    expect(conferirSpecs(raiz)).toEqual([expect.stringMatching(/001-exemplo-acervo é do exemplo.*npm run remover:exemplo/)]);
  }
  const incompleto = comOExemplo({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("01", { acceptanceCriteria: [] })]) });
  rmSync(join(incompleto, EXEMPLO));
  expect(gerarSpecs(incompleto)).toMatchObject({ escritas: [], deFora: 1 });
  rmSync(join(incompleto, JSON_DO_CASE));
  expect(conferirSpecs(incompleto)).toEqual([expect.stringMatching(/é do exemplo.*npm run remover:exemplo/)]);
});

test("o contexto do exemplo que muda de nome continua na pasta do exemplo", () => {
  const raiz = comOExemplo({ [EXEMPLO]: doExemplo().replace('"Acervo"', '"Catálogo"') });
  expect(gerarSpecs(raiz).escritas).toEqual([EXEMPLO_NA_SPEC]);
  expect(conferirSpecs(raiz)).toEqual([]);
});

test("dois contextos viram um: gerar de novo, com a pasta antiga ainda lá, não desfaz a situação nem diz que o caso de uso saiu", () => {
  const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03"), outroCaso({ context: "Multas" })]) });
  gerarSpecs(raiz);
  escrever(raiz, JSON_DO_CASE, projetoDoCase([casoDeUso("03"), outroCaso()]));
  gerarSpecs(raiz);
  escrever(raiz, SPEC, ler(raiz).replaceAll("**Situação**: Especificada", "**Situação**: Implementada"));
  const { escritas, avisos } = gerarSpecs(raiz);
  expect(escritas).toEqual([]);
  expect(ler(raiz)).not.toContain("**Situação**: Especificada");
  expect(avisos.filter((aviso) => !aviso.includes("RN-02"))).toEqual([expect.stringMatching(/specs\/002-multas não é mais.*para specs\/001-circulacao e apague/)]);
  // Nem quando o contexto que ficou muda de nome antes de a pasta antiga sair.
  escrever(raiz, JSON_DO_CASE, projetoDoCase([casoDeUso("03", { context: "Empréstimos" }), outroCaso({ context: "Empréstimos" })]));
  expect(gerarSpecs(raiz).avisos.filter((aviso) => aviso.includes("UC0"))).toEqual([]);
  expect(ler(raiz)).toMatch(/Especificação: Empréstimos/);
  expect(ler(raiz)).not.toContain("**Situação**: Especificada");
});

test("a conferência manda gerar antes de apagar a pasta: é o npm run specs que lê a situação dela", () => {
  const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03"), outroCaso({ context: "Multas" })]) });
  gerarSpecs(raiz);
  escrever(raiz, JSON_DO_CASE, projetoDoCase([casoDeUso("03")]));
  expect(conferirSpecs(raiz)).toEqual([expect.stringMatching(/specs\/002-multas não é mais de nenhum contexto do IACASE\. Rode npm run specs/)]);
  expect(conferirSpecs(raiz)[0]).not.toContain("apague");
  // Ninguém ficou com o caso de uso dela: não há pasta nova, e o JSON pode ser antigo.
  const { avisos } = gerarSpecs(raiz);
  expect(avisos).toContainEqual(expect.stringMatching(/UC04.*não está mais no IACASE.*antigo/));
  expect(avisos).toContainEqual(expect.stringMatching(/specs\/002-multas não é mais.*Se o que ela dizia saiu mesmo do projeto, apague/));
});

test("o contexto que mudou de nome continua no módulo que já existe", () => {
  const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03")]), "packages/modules/circulacao/module.ts": "" });
  gerarSpecs(raiz);
  escrever(raiz, JSON_DO_CASE, projetoDoCase([casoDeUso("03", { context: "Empréstimos" })]));
  expect(gerarSpecs(raiz).avisos).toContainEqual(expect.stringMatching(/agora se chama Empréstimos.*módulo continua sendo packages\/modules\/circulacao/));
  expect(ler(raiz)).toContain("**Módulo**: `packages/modules/circulacao`");
  expect(casosDeUso(raiz)[0]).toMatchObject({ contexto: "Empréstimos", modulo: "circulacao" });
  expect([gerarSpecs(raiz).escritas, conferirSpecs(raiz)]).toEqual([[], []]);
  // Um contexto novo com o nome antigo é o dono do módulo.
  escrever(raiz, JSON_DO_CASE, projetoDoCase([casoDeUso("03", { context: "Empréstimos" }), outroCaso()]));
  gerarSpecs(raiz);
  expect(casosDeUso(raiz).map(({ codigo, modulo }) => [codigo, modulo])).toEqual([["UC03", "emprestimos"], ["UC04", "circulacao"]]);
});

test("a regra vem da lista do IACASE, com o tipo, e o requisito não funcional entra na spec do requisito em que pesa", () => {
  const requirementsDoc = {
    functionalCategories: [
      { requirements: [{ id: "RF13", businessRuleIds: ["RN-01"], supplementaryIds: ["RNF02"], nonFunctionalNotes: "RN-01 — texto antigo.\nRN-03 — só no campo antigo." }, { id: "RF20", supplementaryIds: ["RNF01"] }] },
    ],
    businessRules: [
      { id: "RN-01", statement: "Aluno com multa não retira exemplar.", type: "Restrição" },
      { id: "RN-02", statement: "O prazo é de 14 dias." },
    ],
    supplementaryRequirements: [
      { id: "RNF01", category: "Segurança", name: "Senha", description: "A senha expira." },
      { id: "RNF02", category: "Desempenho", name: "Balcão", description: "O empréstimo não segura a fila.", measure: "95% em até 1 segundo." },
      { id: "RNF03", category: "Implementação", name: "Fronteiras", description: "Vale para o sistema todo." },
    ],
  };
  const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03", { acceptanceCriteria: [criterio(1, "main", { rules: "RN-01, RN-02, RN-03" }), criterio(2, "FA1")] })], { requirementsDoc }) });
  expect(gerarSpecs(raiz).avisos).toEqual([]);
  expect(ler(raiz)).toMatch(
    /## Regras de negócio\n\n- `RN-01` \(restrição\): Aluno com multa não retira exemplar\.\n- `RN-02`: O prazo é de 14 dias\.\n- `RN-03`: só no campo antigo\.\n\n## Requisitos não funcionais\n\n- `RNF02` \(desempenho; pesa no UC03\): O empréstimo não segura a fila\. Como se confere: 95% em até 1 segundo\.\n$/,
  );
  expect(conferirSpecs(raiz)).toEqual([]);
});

test("o requisito não funcional que vale para o sistema todo entra em toda spec, com essa marca", () => {
  const requirementsDoc = {
    functionalCategories: [{ requirements: [{ id: "RF13", supplementaryIds: ["RNF02"] }, { id: "RF14" }] }],
    supplementaryRequirements: [
      { id: "RNF01", category: "Segurança", name: "Registro", description: "Toda mudança fica registrada.", appliesToAll: true },
      { id: "RNF02", category: "", name: "Balcão", description: "Não segura a fila." },
      { id: "RNF03", category: "Legal", name: "LGPD", description: "Ninguém disse onde pesa.", appliesToAll: false },
    ],
  };
  const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03"), casoDeUso("07", { context: "Acervo", linkedRequirementIds: ["RF14"] })], { requirementsDoc }) });
  gerarSpecs(raiz);
  const doSistema = "- `RNF01` (segurança; vale para o sistema todo): Toda mudança fica registrada.";
  expect(ler(raiz)).toMatch(new RegExp(`## Requisitos não funcionais\n\n${doSistema.replace(/[()]/g, "\\$&")}\n- \`RNF02\` \\(pesa no UC03\\): Não segura a fila\\.\n$`));
  expect(ler(raiz, "specs/002-acervo/spec.md")).toMatch(/## Requisitos não funcionais\n\n- `RNF01` .*\n$/);
  expect(lerCriterios(ler(raiz))).toMatchObject({ erros: [], casos: [{ numero: 3 }] });
  expect(casosDeUso(raiz).map(({ codigo, criterios }) => [codigo, criterios.length])).toEqual([["UC03", 2], ["UC07", 2]]);
});

test("a regra que só serve a requisito que fica para depois não pede critério", () => {
  const avisosCom = (postponed) => {
    const requirementsDoc = {
      functionalCategories: [{ requirements: [{ id: "RF13", businessRuleIds: ["RN-01"] }, { id: "RF14", businessRuleIds: ["RN-02"], postponed }] }],
      businessRules: [{ id: "RN-01", statement: "Aluno com multa não retira exemplar." }, { id: "RN-02", statement: "No máximo 3 empréstimos." }],
    };
    return gerarSpecs(projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03")], { requirementsDoc }) })).avisos;
  };
  expect(avisosCom(false)).toEqual([expect.stringMatching(/RN-02.*nenhum critério/)]);
  expect(avisosCom(true)).toEqual([]);
});

test("número solto no campo Regra só é regra logo depois de outra", () => {
  const citadas = (rules) => {
    const raiz = projeto({ [JSON_DO_CASE]: projetoDoCase([casoDeUso("03", { alternativeFlows: [], acceptanceCriteria: [criterio(1, "main", { rules })] })]) });
    gerarSpecs(raiz);
    return [.../\((.*); fluxo principal\)/.exec(ler(raiz))?.[1].matchAll(/RN-\d+/g) ?? []].map(([id]) => id);
  };
  expect(citadas("RN-05, 14 dias letivos")).toEqual(["RN-05"]);
  expect(citadas("RN-02 (3 exemplares)")).toEqual(["RN-02"]);
  expect(citadas("RN-01, 02 e 03")).toEqual(["RN-01", "RN-02", "RN-03"]);
  expect(citadas("01/02")).toEqual(["RN-01", "RN-02"]);
  expect(citadas("RN 1 e RN 2.")).toEqual(["RN-01", "RN-02"]);
  expect(citadas("RNF-05, 06")).toEqual([]);
});

test("a marca invisível que o Windows põe no começo do arquivo não atrapalha", () => {
  const raiz = projeto({ [JSON_DO_CASE]: `\uFEFF${projetoDoCase([casoDeUso("03")])}` });
  gerarSpecs(raiz);
  escrever(raiz, SPEC, `\uFEFF${ler(raiz)}`);
  expect(casosDeUso(raiz)).toMatchObject([{ codigo: "UC03", contexto: "Circulação" }]);
  expect(conferirSpecs(raiz)).toEqual([]);
});

test("diz que arquivo leu e avisa quando só há o do exemplo", () => {
  const exemplo = projeto({ [EXEMPLO]: doExemplo() });
  const soExemplo = gerarSpecs(exemplo);
  expect(soExemplo.lidos).toEqual([EXEMPLO]);
  expect(soExemplo.avisos).toContainEqual(expect.stringMatching(/só há o projeto do exemplo.*com o seu projeto aberto/));
  escrever(exemplo, JSON_DO_CASE, projetoDoCase([casoDeUso("03")]));
  const comOSeu = gerarSpecs(exemplo);
  expect(comOSeu.lidos).toEqual([JSON_DO_CASE, EXEMPLO].sort());
  expect(comOSeu.avisos).not.toContainEqual(expect.stringMatching(/só há o projeto do exemplo/));
});
