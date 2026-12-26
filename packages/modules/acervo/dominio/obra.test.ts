import { ProblemError } from "@projeto/core";
import { describe, expect, test } from "vitest";
import { type CatalogarObraInput, Isbn, Obra, TituloDaObra } from "./obra.ts";

const DDD: CatalogarObraInput = {
  titulo: "  Domain-Driven Design ",
  autores: [" Eric Evans"],
  assunto: "Arquitetura de Software ",
  isbn: " 978-0-321-12521-7 ",
};

/** Os campos que a regra recusou, para conferir o motivo e não só que houve erro. */
function camposRecusados(acao: () => unknown): string[] {
  try {
    acao();
  } catch (error) {
    if (error instanceof ProblemError) return (error.errors ?? []).map((e) => e.field);
    throw error;
  }
  return [];
}

describe("spec 001 · agregado Obra", () => {
  test("[1.1] nasce com os textos sem espaço nas pontas e o ISBN sem hífens", () => {
    const { props } = Obra.catalogar(DDD, new Date("2026-12-26T12:00:00Z"));
    expect(props.titulo.valor).toBe("Domain-Driven Design");
    expect(props.autores).toEqual(["Eric Evans"]);
    expect(props.assunto).toBe("Arquitetura de Software");
    expect(props.isbn?.valor).toBe("9780321125217");
    expect(props.criadoEm).toBe("2026-12-26T12:00:00.000Z");
  });

  test("[1.1] o ISBN é opcional, e o ISBN-10 com X vale", () => {
    expect(Obra.catalogar({ ...DDD, isbn: "  " }).props.isbn).toBeNull();
    expect(Obra.catalogar({ ...DDD, isbn: null }).props.isbn).toBeNull();
    expect(Isbn.de("0-8044-2957-x").valor).toBe("080442957X");
  });

  test("[1.2] recusa ISBN com dígito verificador errado ou tamanho errado", () => {
    for (const isbn of ["978-0-321-12521-0", "0306406159", "97803211252170", "978032112521"]) {
      expect(camposRecusados(() => Obra.catalogar({ ...DDD, isbn })), isbn).toEqual(["isbn"]);
    }
  });

  test("[1.2] os limites, um de cada lado: título com 200 e 201, autores com 0, 20 e 21", () => {
    expect(TituloDaObra.de("a".repeat(200)).valor).toHaveLength(200);
    expect(camposRecusados(() => TituloDaObra.de("a".repeat(201)))).toEqual(["titulo"]);
    expect(camposRecusados(() => TituloDaObra.de("   "))).toEqual(["titulo"]);
    const autores = (n: number) => () => Obra.catalogar({ ...DDD, autores: Array(n).fill("Autor") });
    expect(camposRecusados(autores(20))).toEqual([]);
    expect(camposRecusados(autores(21))).toEqual(["autores"]);
    expect(camposRecusados(autores(0))).toEqual(["autores"]);
    expect(camposRecusados(() => Obra.catalogar({ ...DDD, autores: ["Eric Evans", " "] }))).toEqual(["autores.1"]);
  });
});
