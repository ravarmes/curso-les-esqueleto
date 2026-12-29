import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, test } from "vitest";
import { cortarExemplo, inserirAntesDoMarcador, trocarTrecho } from "./lib/marcadores.mjs";
import { formas, validarNome } from "./lib/nomes.mjs";
import { Mudancas } from "./lib/projeto.mjs";

describe("nomes", () => {
  test("aceita o nome do negócio em minúsculas, com hífen", () => {
    for (const nome of ["circulacao", "ordem-de-servico", "nota2"]) expect(validarNome(nome)).toEqual({ ok: true, nome });
  });

  test("recusa e sugere a forma certa", () => {
    const casos = { "Emprestar Exemplar": "emprestar-exemplar", Empréstimo: "emprestimo", emprestarExemplar: "emprestar-exemplar", ordem_servico: "ordem-servico", "-pedidos-": "pedidos" };
    for (const [errado, certo] of Object.entries(casos)) {
      expect(validarNome(errado), errado).toMatchObject({ ok: false, sugestao: certo });
    }
  });

  test("recusa o que o esqueleto já usa e as palavras reservadas do PostgreSQL, sem sugerir outra reservada", () => {
    for (const nome of ["auth", "auditoria", "core", "comum", "order", "user"]) {
      expect(validarNome(nome), nome).toMatchObject({ ok: false, sugestao: null });
    }
    expect(validarNome("order").motivo).toMatch(/PostgreSQL/);
    expect(validarNome("User")).toMatchObject({ ok: false, sugestao: null });
    for (const nome of ["", "  ", undefined, "!!!", "a".repeat(41)]) expect(validarNome(nome).ok).toBe(false);
  });

  test("escreve o mesmo nome em cada grafia", () => {
    expect(formas("ordem-de-servico")).toEqual({
      kebab: "ordem-de-servico",
      pascal: "OrdemDeServico",
      camel: "ordemDeServico",
      snake: "ordem_de_servico",
      constante: "ORDEM_DE_SERVICO",
      frase: "Ordem de servico",
    });
  });
});

describe("marcadores", () => {
  const TEXTO = "function a() {\n  um();\n  // [novo:fatia] registros\n}\n";

  test("insere acima do marcador, com o recuo dele, e mantém a quebra de linha do arquivo", () => {
    const esperado = "function a() {\n  um();\n  dois();\n  // [novo:fatia] registros\n}\n";
    expect(inserirAntesDoMarcador(TEXTO, "[novo:fatia] registros", ["dois();"])).toBe(esperado);
    const crlf = (t) => t.replaceAll("\n", "\r\n");
    expect(inserirAntesDoMarcador(crlf(TEXTO), "[novo:fatia] registros", ["dois();"])).toBe(crlf(esperado));
  });

  test("num arquivo que mistura LF e CRLF, mexe só no lugar certo e deixa as outras linhas como estavam", () => {
    const comUmCrlf = TEXTO.replace("um();\n", "um();\r\n");
    expect(inserirAntesDoMarcador(comUmCrlf, "[novo:fatia] registros", ["dois();"])).toBe(
      "function a() {\n  um();\r\n  dois();\n  // [novo:fatia] registros\n}\n",
    );
    expect(cortarExemplo("a\nb\n// [exemplo:inicio]\nc\r\n// [exemplo:fim]\nd\n")).toBe("a\nb\nd\n");
  });

  test("sem o marcador, para e diz o arquivo e o que falta", () => {
    expect(() => inserirAntesDoMarcador("vazio", "[novo:fatia] registros", ["x"], "module.ts")).toThrow(/novo:fatia\] registros.*module\.ts/s);
  });

  test("troca só o trecho entre as marcas, em LF e CRLF, e devolve null quando falta uma", () => {
    const texto = "a\n<!-- [specs:visao:inicio] velho -->\nb\n<!-- [specs:visao:fim] -->\nc\n";
    const novo = "<!-- [specs:visao:inicio] novo -->\nd\n";
    const esperado = "a\n<!-- [specs:visao:inicio] novo -->\nd\n<!-- [specs:visao:fim] -->\nc\n";
    expect(trocarTrecho(texto, "specs:visao", novo)).toBe(esperado);
    expect(trocarTrecho(texto.replaceAll("\n", "\r\n"), "specs:visao", novo)).toBe(esperado.replaceAll("\n", "\r\n"));
    for (const sem of ["inicio", "fim"]) expect(trocarTrecho(texto.replace(`[specs:visao:${sem}]`, ""), "specs:visao", novo)).toBeNull();
    expect(trocarTrecho("[specs:visao:fim]\n[specs:visao:inicio]\n", "specs:visao", novo)).toBeNull();
  });

  test("corta o exemplo inteiro, em LF e CRLF, e recusa marcador sem par", () => {
    const texto = "a\n\n// [exemplo:inicio]\nb\n// [exemplo:fim]\n\nc\n# [exemplo:inicio]\nd\n# [exemplo:fim]\n";
    expect(cortarExemplo(texto)).toBe("a\n\nc\n");
    expect(cortarExemplo(texto.replaceAll("\n", "\r\n"))).toBe("a\r\n\r\nc\r\n");
    expect(() => cortarExemplo("// [exemplo:inicio]\nb\n", "x.ts")).toThrow(/x\.ts.*exemplo:fim/);
    expect(() => cortarExemplo("b\n// [exemplo:fim]\n", "x.ts")).toThrow(/x\.ts/);
  });
});

describe("mudanças em arquivos", () => {
  const pastas = [];
  afterEach(() => pastas.splice(0).forEach((p) => rmSync(p, { recursive: true, force: true })));
  function pasta() {
    const raiz = mkdtempSync(join(tmpdir(), "mudanças "));
    pastas.push(raiz);
    writeFileSync(join(raiz, "a.txt"), "um");
    return raiz;
  }

  test("arquivo que já existe não é sobrescrito, e nada mais é gravado", () => {
    const raiz = pasta();
    const mudancas = new Mudancas(raiz);
    mudancas.editar("a.txt", (t) => `${t} dois`);
    expect(() => mudancas.criar("a.txt", "x")).toThrow(/já existe/);
    expect(readFileSync(join(raiz, "a.txt"), "utf8")).toBe("um");
  });

  test("se uma gravação falha no meio, o que já foi escrito volta atrás", () => {
    const raiz = pasta();
    const mudancas = new Mudancas(raiz);
    mudancas.editar("a.txt", (t) => `${t} dois`);
    mudancas.criar("novo.txt", "x");
    // `a.txt` é um arquivo: criar algo dentro dele falha na hora de gravar.
    mudancas.criar("a.txt/b.txt", "x");
    expect(() => mudancas.gravar()).toThrow();
    expect(readFileSync(join(raiz, "a.txt"), "utf8")).toBe("um");
    expect(() => readFileSync(join(raiz, "novo.txt"))).toThrow();
  });
});
