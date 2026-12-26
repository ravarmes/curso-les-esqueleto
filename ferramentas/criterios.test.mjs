import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, test } from "vitest";
import { conferirCriterios } from "./criterios.mjs";
import { criteriosNosTestes, criteriosQuePassaram, lerCriterios } from "./lib/criterios.mjs";

const SPEC = `# Especificação

### História 1 · Emprestar exemplar

**Situação**: Implementada

- **[1.1]** **Dado** …
- **[1.2]** **Dado** …
- **[1.3]** (tela) **Dado** …

### História 2 · Devolver exemplar

**Situação**: Especificada

- **[2.1]** **Dado** …

## Casos de borda

- Empréstimo no último dia (\`[1.2]\`)
`;

const citados = (codigo) => Object.fromEntries([...criteriosNosTestes(codigo).porSpec].map(([s, ids]) => [s, [...ids].sort()]));

describe("os critérios da spec", () => {
  test("lê as histórias, a situação, os critérios e a marca (tela), também com CRLF", () => {
    for (const texto of [SPEC, SPEC.replaceAll("\n", "\r\n")]) {
      const { historias, erros } = lerCriterios(texto);
      expect(erros).toEqual([]);
      expect(historias.map((h) => [h.numero, h.titulo, h.situacao])).toEqual([
        [1, "Emprestar exemplar", "Implementada"],
        [2, "Devolver exemplar", "Especificada"],
      ]);
      expect(historias[0].criterios.map((c) => [c.id, c.tela])).toEqual([["1.1", false], ["1.2", false], ["1.3", true]]);
    }
  });

  test("situação ausente ou escrita errada é erro que diz a linha", () => {
    expect(lerCriterios(SPEC.replace("**Situação**: Implementada\n", "")).erros).toEqual([expect.stringMatching(/linha 3.*situação/)]);
    expect(lerCriterios(SPEC.replace("Implementada", "implementado")).erros).toEqual([expect.stringMatching(/linha 5.*"implementado"/)]);
  });

  test("critério repetido, na história errada ou fora de uma história é erro", () => {
    expect(lerCriterios(SPEC.replace("[1.2]** ", "[1.1]** ")).erros).toEqual([expect.stringMatching(/linha 8.*já aparece na linha 7/)]);
    expect(lerCriterios(SPEC.replace("[2.1]", "[1.4]")).erros[0]).toMatch(/linha 15.*história 2/);
    expect(lerCriterios("## Critérios\n- **[1.1]** x").erros[0]).toMatch(/fora de uma história/);
  });

  test("critério escrito de outro jeito e bloco de código sem fechar são erro, em vez de sumir da conta", () => {
    for (const outro of ["2. **[1.2]**", "- [ ] **[1.2]**", "- __[1.2]__", "| [1.2] |", "**[1.2]**"]) {
      expect(lerCriterios(SPEC.replace("- **[1.2]**", outro)).erros, outro).toEqual([expect.stringMatching(/linha 8.*"- \*\*\[1\.2\]\*\*/)]);
    }
    expect(lerCriterios(SPEC.replace("### História 2", "```\n### História 2")).erros).toEqual([expect.stringMatching(/linha 11.*não fecha/)]);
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

  test("história Implementada com critério sem teste falha e diz qual; a Especificada e a de tela não são cobradas", () => {
    const { falhas, total, cobertos } = conferirCriterios(
      projeto({ "specs/002-circulacao/spec.md": SPEC, [TESTE]: `describe("spec 002", () => { test("[1.1] a", () => {}); });` }),
    );
    expect(falhas).toEqual([expect.stringMatching(/spec 002.*\[1\.2\].*linha 8/)]);
    expect([cobertos, total]).toEqual([1, 2]);
  });

  test("com todos os testes passa, e avisa do critério que não existe e da história que já pode ser marcada", () => {
    const { falhas, avisos } = conferirCriterios(
      projeto({
        "specs/002-circulacao/spec.md": SPEC,
        [TESTE]: `describe("spec 002", () => { test("[1.1]-[1.2] a", () => {}); test("[2.1] [9.9] b", () => {}); });`,
      }),
    );
    expect(falhas).toEqual([]);
    expect(avisos).toEqual([expect.stringMatching(/\[9\.9\]/), expect.stringMatching(/história 2.*Implementada/)]);
  });

  test("no verificar, só conta o teste que rodou e passou", () => {
    const raiz = projeto({
      "specs/002-circulacao/spec.md": SPEC,
      [TESTE]: `describe("spec 002", () => { test("[1.1] a", () => {}); test.skipIf(true)("[1.2] b", () => {}); });`,
    });
    const caso = (title, status) => ({ title, status, ancestorTitles: ["spec 002 · emprestar"] });
    const passaram = criteriosQuePassaram({ testResults: [{ assertionResults: [caso("[1.1] a", "passed"), caso("[1.2] b", "skipped")] }] });
    expect(conferirCriterios(raiz).falhas).toEqual([]);
    expect(conferirCriterios(raiz, passaram).falhas).toEqual([expect.stringMatching(/\[1\.2\] não rodou ou não passou/)]);
  });

  test("a história Especificada mostra quantos critérios já têm teste", () => {
    const especificada = SPEC.replace("Implementada", "Especificada");
    const { linhas } = conferirCriterios(projeto({ "specs/002-circulacao/spec.md": especificada, [TESTE]: `describe("spec 002", () => { test("[1.1] a", () => {}); });` }));
    expect(linhas).toEqual(["spec 002: 0 de 2 histórias implementadas; 1 de 3 critérios com teste nas que ainda estão como Especificada"]);
  });

  test("sem specs nem testes não falha; pasta sem número falha", () => {
    expect(conferirCriterios(projeto({ "package.json": "{}" })).falhas).toEqual([]);
    expect(conferirCriterios(projeto({ "specs/circulacao/spec.md": SPEC })).falhas).toEqual([expect.stringMatching(/três dígitos/)]);
  });
});
