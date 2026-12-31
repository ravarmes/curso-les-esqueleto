import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, test } from "vitest";
import { conferirCriterios } from "./criterios.mjs";
import { criteriosNosTestes, criteriosQuePassaram, lerCriterios } from "./lib/criterios.mjs";

const SPEC = `# Especificação

### UC01 · Emprestar exemplar

**Situação**: Implementada

- **[1.1]** **Dado** …
- **[1.2]** **Dado** …
- **[1.3]** **Dado** …

### UC02 · Devolver exemplar

**Situação**: Especificada

- **[2.1]** **Dado** …

## Casos de borda

- Empréstimo no último dia (\`[1.2]\`)
`;

const citados = (codigo) => Object.fromEntries([...criteriosNosTestes(codigo).porSpec].map(([s, ids]) => [s, [...ids].sort()]));

describe("os critérios da spec", () => {
  test("lê os casos de uso, a situação e os critérios, também com CRLF", () => {
    for (const texto of [SPEC, SPEC.replaceAll("\n", "\r\n")]) {
      const { casos, erros } = lerCriterios(texto);
      expect(erros).toEqual([]);
      expect(casos.map((c) => [c.numero, c.titulo, c.situacao])).toEqual([
        [1, "Emprestar exemplar", "Implementada"],
        [2, "Devolver exemplar", "Especificada"],
      ]);
      expect(casos[0].criterios.map((c) => c.id)).toEqual(["1.1", "1.2", "1.3"]);
    }
  });

  test("situação ausente ou escrita errada é erro que diz a linha", () => {
    expect(lerCriterios(SPEC.replace("**Situação**: Implementada\n", "")).erros).toEqual([expect.stringMatching(/linha 3.*situação/)]);
    expect(lerCriterios(SPEC.replace("Implementada", "implementado")).erros).toEqual([expect.stringMatching(/linha 5.*"implementado"/)]);
  });

  test("critério repetido, no caso de uso errado ou fora de um caso de uso é erro", () => {
    expect(lerCriterios(SPEC.replace("[1.2]** ", "[1.1]** ")).erros).toEqual([expect.stringMatching(/linha 8.*já aparece na linha 7/)]);
    expect(lerCriterios(SPEC.replace("[2.1]", "[1.4]")).erros[0]).toMatch(/linha 15.*UC02/);
    expect(lerCriterios("## Critérios\n- **[1.1]** x").erros[0]).toMatch(/fora de um caso de uso/);
  });

  test("critério escrito de outro jeito e bloco de código sem fechar são erro, em vez de sumir da conta", () => {
    for (const outro of ["2. **[1.2]**", "- [ ] **[1.2]**", "- __[1.2]__", "| [1.2] |", "**[1.2]**"]) {
      expect(lerCriterios(SPEC.replace("- **[1.2]**", outro)).erros, outro).toEqual([expect.stringMatching(/linha 8.*"- \*\*\[1\.2\]\*\*/)]);
    }
    expect(lerCriterios(SPEC.replace("### UC02", "```\n### UC02")).erros).toEqual([expect.stringMatching(/linha 11.*não fecha/)]);
    expect(lerCriterios(SPEC.replace("**Dado** …", "**Dado** o mesmo de [1.1]")).erros).toEqual([]);
  });
});

describe("os critérios citados nos testes", () => {
  test("o describe diz a spec, e o nome do teste, o critério ou o intervalo", () => {
    const codigo = `
      describe("spec 002 · emprestar", () => {
        test("[1.1]-[1.3] [2.1] empresta", () => {});
        describe("limites", () => { it.each([1, 2])("[1.5] com %i", () => {}); });
        for (const caso of casos) test(\`[1.6] \${caso}\`, () => {});
      });
      describe("spec 003 · outra", () => { test("[1.1] x", () => {}); });`;
    expect(citados(codigo)).toEqual({ "002": ["1.1", "1.2", "1.3", "1.5", "1.6", "2.1"], "003": ["1.1"] });
  });

  test("teste pulado, pendente, que deve falhar ou comentado não conta", () => {
    const codigo = `
      describe("spec 001", () => {
        test.skip("[1.1] a", () => {});
        test.todo("[1.2] b");
        it.fails("[1.3] c", () => {});
        // test("[1.4] d", () => {});
        test("[1.5] e", { skip: true }, () => {});
        describe.skip("grupo", () => { test("[1.6] f", () => {}); });
        test("[1.7] g", () => { const texto = "[1.8]"; });
      });`;
    expect(citados(codigo)).toEqual({ "001": ["1.7"] });
  });

  test("critério sem spec no describe vira aviso com a linha", () => {
    const { porSpec, avisos } = criteriosNosTestes(`\ntest("[1.1] solto", () => {});`, "a.test.ts");
    expect(porSpec.size).toBe(0);
    expect(avisos).toEqual([expect.stringMatching(/^a\.test\.ts:2: .*\[1\.1\]/)]);
  });
});

describe("a conferência", () => {
  const pastas = [];
  afterEach(() => pastas.splice(0).forEach((p) => rmSync(p, { recursive: true, force: true })));

  function projeto(arquivos) {
    const raiz = mkdtempSync(join(tmpdir(), "critérios "));
    pastas.push(raiz);
    for (const [caminho, texto] of Object.entries(arquivos)) {
      mkdirSync(dirname(join(raiz, caminho)), { recursive: true });
      writeFileSync(join(raiz, caminho), texto);
    }
    return raiz;
  }
  const TESTE = "packages/modules/circulacao/a.test.ts";

  test("caso de uso Implementada com critério sem teste falha e diz qual; o Especificada não é cobrado", () => {
    const { falhas, total, cobertos } = conferirCriterios(
      projeto({ "specs/002-circulacao/spec.md": SPEC, [TESTE]: `describe("spec 002", () => { test("[1.1] [1.3] a", () => {}); });` }),
    );
    expect(falhas).toEqual([expect.stringMatching(/spec 002.*\[1\.2\].*linha 8/)]);
    expect([cobertos, total]).toEqual([2, 3]);
  });

  test("com todos os testes passa, e avisa do critério que não existe e do caso de uso construído, que já pode ir à atividade 14", () => {
    const { falhas, avisos } = conferirCriterios(
      projeto({
        "specs/002-circulacao/spec.md": SPEC,
        [TESTE]: `describe("spec 002", () => { test("[1.1]-[1.3] a", () => {}); test("[2.1] [9.9] b", () => {}); });`,
      }),
    );
    expect(falhas).toEqual([]);
    expect(avisos).toEqual([expect.stringMatching(/\[9\.9\]/), expect.stringMatching(/UC02 está construído.*atividade 14.*Implementada/)]);
  });

  test("o caso de uso com tarefa por fazer não está construído, mesmo que o número de todo critério já apareça num teste", () => {
    const comTarefas = (marca) => projeto({
      "specs/002-circulacao/spec.md": SPEC,
      "specs/002-circulacao/tasks.md": `## UC02 · Devolver\n\n### Atividade 12: o código\n\n- [x] T001 domínio\n\n### Atividade 13: a tela\n\n- [${marca}] T002 tela\n\n### Atividade 14: a verificação\n\n- [ ] T003 revisão\n`,
      [TESTE]: `describe("spec 002", () => { test("[1.1] [1.2] [1.3] [2.1] a", () => {}); });`,
    });
    expect(conferirCriterios(comTarefas(" ")).avisos).toEqual([]);
    expect(conferirCriterios(comTarefas("x")).avisos).toEqual([expect.stringMatching(/UC02 está construído/)]);
  });

  test("com as tarefas fora dos títulos das atividades, não dá para dizer que está construído", () => {
    const { avisos } = conferirCriterios(projeto({
      "specs/002-circulacao/spec.md": SPEC,
      "specs/002-circulacao/tasks.md": "## UC02 · Devolver\n\n- [x] T001 domínio\n- [ ] T002 tela\n",
      [TESTE]: `describe("spec 002", () => { test("[1.1] [1.2] [1.3] [2.1] a", () => {}); });`,
    }));
    expect(avisos).toEqual([]);
  });

  test("no verificar, só conta o teste que rodou e passou", () => {
    const raiz = projeto({
      "specs/002-circulacao/spec.md": SPEC,
      [TESTE]: `describe("spec 002", () => { test("[1.1] [1.3] a", () => {}); test.skipIf(true)("[1.2] b", () => {}); });`,
    });
    const caso = (title, status) => ({ title, status, ancestorTitles: ["spec 002 · emprestar"] });
    const passaram = criteriosQuePassaram({ testResults: [{ assertionResults: [caso("[1.1] [1.3] a", "passed"), caso("[1.2] b", "skipped")] }] });
    expect(conferirCriterios(raiz).falhas).toEqual([]);
    expect(conferirCriterios(raiz, passaram).falhas).toEqual([expect.stringMatching(/\[1\.2\] não rodou ou não passou/)]);
  });

  test("o critério que só o teste da tela cita conta, mas vira aviso: a API dele é de mentira", () => {
    const { falhas, avisos } = conferirCriterios(
      projeto({
        "specs/002-circulacao/spec.md": SPEC,
        [TESTE]: `describe("spec 002", () => { test("[1.1] [1.3] a", () => {}); });`,
        "apps/web/src/paginas/Emprestimo.test.tsx": `describe("spec 002", () => { test("[1.1] [1.2] b", () => {}); });`,
      }),
    );
    expect(falhas).toEqual([]);
    expect(avisos).toEqual([expect.stringMatching(/spec 002: só o teste da tela cita \[1\.2\]/)]);
  });

  test("o caso de uso Especificada mostra quantos critérios já têm teste e, se já começou, quais faltam", () => {
    const especificada = SPEC.replace("Implementada", "Especificada");
    const { linhas } = conferirCriterios(projeto({ "specs/002-circulacao/spec.md": especificada, [TESTE]: `describe("spec 002", () => { test("[1.1] a", () => {}); });` }));
    expect(linhas).toEqual([
      "spec 002: 0 de 2 casos de uso implementados; 1 de 4 critérios com teste nos que ainda estão como Especificada",
      "  UC01: ainda sem teste [1.2], [1.3]",
    ]);
  });

  test("sem specs nem testes não falha; pasta sem número falha", () => {
    expect(conferirCriterios(projeto({ "package.json": "{}" })).falhas).toEqual([]);
    expect(conferirCriterios(projeto({ "specs/circulacao/spec.md": SPEC })).falhas).toEqual([expect.stringMatching(/três dígitos/)]);
  });
});
