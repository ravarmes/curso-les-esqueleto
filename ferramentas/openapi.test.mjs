import { describe, expect, test } from "vitest";
import { z } from "zod";
import { DateOnlySchema, IdSchema, TimestampSchema } from "../packages/contract/src/comum.ts";
import { lerParametro } from "./lib/openapi.mjs";

const naConsulta = (schema, resto = {}) => lerParametro({ name: "filtro", in: "query", required: true, schema, ...resto });
const naRota = (schema, resto = {}) => lerParametro({ name: "codigo", in: "path", required: true, schema, ...resto });

/** Roda o esquema que o gerador escreveu, como a fatia vai rodar. */
function rodar({ zod }) {
  return new Function("z", "DateOnlySchema", "IdSchema", "TimestampSchema", `return ${zod};`)(z, DateOnlySchema, IdSchema, TimestampSchema);
}

describe("o esquema Zod que o novo:fatia escreve para cada parâmetro da rota", () => {
  test("copia do contrato o formato e os limites", () => {
    expect(naConsulta({ type: "string", format: "uuid" }).zod).toBe("IdSchema");
    expect(naConsulta({ type: "string", format: "date" }).zod).toBe("DateOnlySchema");
    expect(naConsulta({ type: "string", format: "date-time" }).zod).toBe("TimestampSchema");
    expect(naConsulta({ type: "string", minLength: 2, maxLength: 60 }).zod).toBe("z.string().trim().min(2).max(60)");
    expect(naConsulta({ type: "string", enum: ["aberta", "encerrada"] }).zod).toBe('z.enum(["aberta", "encerrada"])');
    expect(naConsulta({ type: "integer", minimum: 1, maximum: 12 }).zod).toBe("z.string().trim().min(1).transform(Number).pipe(z.number().int().min(1).max(12))");
  });

  test("não inventa limite que o contrato não tem, e nem o texto vazio passa pela rota", () => {
    expect(naConsulta({ type: "string" }).zod).toBe("z.string().trim()");
    expect(naConsulta(undefined).zod).toBe("z.string().trim()");
    expect(naRota({ type: "string", maxLength: 7 }).zod).toBe("z.string().trim().min(1).max(7)");
  });

  test("sim ou não chega como texto: 'false' não pode virar verdadeiro", () => {
    const esquema = rodar(naConsulta({ type: "boolean" }));
    expect([esquema.parse("true"), esquema.parse("false")]).toEqual([true, false]);
  });

  test("número vazio é recusado, e não vira zero", () => {
    const preco = rodar(naConsulta({ type: ["number", "null"], minimum: 0 }));
    expect(preco.parse("12.5")).toBe(12.5);
    for (const errado of ["", " ", "abc", "Infinity", "-1"]) expect(preco.safeParse(errado).success, errado).toBe(false);
  });

  test("os limites exclusivos, o múltiplo e a lista de números também valem", () => {
    const nota = rodar(naConsulta({ type: "number", exclusiveMinimum: 0, exclusiveMaximum: 10, multipleOf: 0.5 }));
    expect(nota.parse("9.5")).toBe(9.5);
    for (const errado of ["0", "10", "9.7"]) expect(nota.safeParse(errado).success, errado).toBe(false);

    const parcelas = rodar(naConsulta({ type: "integer", enum: [1, 3, 6] }));
    expect(parcelas.parse("3")).toBe(3);
    expect(parcelas.safeParse("2").success).toBe(false);
    expect(naConsulta({ type: ["string", "null"], enum: ["aberta", null] }).zod).toBe('z.enum(["aberta"])');
  });

  test("o parâmetro opcional pode faltar, e o que tem default chega com ele", () => {
    expect(naConsulta({ type: "string" }, { required: false }).zod).toBe("z.string().trim().optional()");
    expect(rodar(naConsulta({ type: "integer", default: 7 }, { required: false })).parse(undefined)).toBe(7);
    expect(rodar(naConsulta({ type: "boolean", default: false }, { required: false })).parse(undefined)).toBe(false);
    expect(rodar(naConsulta({ type: "integer", enum: [1, 3, 6], default: 3 }, { required: false })).parse(undefined)).toBe(3);
  });

  test("o default sai do tipo que o esquema devolve, mesmo sem aspas no contrato", () => {
    expect(naConsulta({ type: "string", pattern: "^\\d{4}$", default: 2027 }, { required: false }).zod).toMatch(/\.default\("2027"\)$/);
    expect(naConsulta({ enum: [1, 3, 6], default: 3 }, { required: false }).zod).toBe('z.enum(["1", "3", "6"]).default("3")');
    expect(naConsulta({ type: ["string", "null"], default: null }, { required: false }).zod).toBe("z.string().trim().optional()");
  });

  test("o pattern do contrato vira uma expressão regular, com a barra escapada e com acento", () => {
    expect(naConsulta({ type: "string", pattern: "^\\d{2}/\\d{4}$" }).zod).toBe("z.string().trim().regex(/^\\d{2}\\/\\d{4}$/u)");
    expect(rodar(naConsulta({ type: "string", pattern: "^\\p{L}+$" })).parse("São")).toBe("São");
    expect(rodar(naConsulta({ type: "string", pattern: "^[\\w\\-]+\\@x$" })).parse("a-b@x")).toBe("a-b@x");
    expect(() => naConsulta({ type: "string", pattern: "([" })).toThrow(/pattern do parâmetro filtro/);
  });

  test("o limite que o gerador não traduz é dito, e não some calado", () => {
    expect(naConsulta({ type: "string", maxLength: 7 }).semTraducao).toEqual([]);
    expect(naConsulta({ type: "string", format: "email" }).semTraducao).toEqual(["format: email"]);
    expect(naConsulta({ type: "array", items: { type: "string" } }).semTraducao).toEqual(["type: array"]);
    expect(naConsulta({ anyOf: [{ type: "string" }, { type: "null" }] }).semTraducao).toEqual(["anyOf"]);
  });
});

describe("o valor de exemplo que vai para o endereço do teste gerado", () => {
  test("passa pelo esquema que o próprio gerador escreveu", () => {
    const schemas = [
      undefined,
      { type: "string", format: "uuid" },
      { type: "string", format: "date" },
      { type: "string", format: "date-time" },
      { type: "string", minLength: 11, maxLength: 11 },
      { type: "string", maxLength: 3 },
      { type: "string", enum: ["aberta", "encerrada"] },
      { type: "boolean" },
      { type: "integer" },
      { type: "integer", minimum: 2000, maximum: 2100 },
      { type: "integer", maximum: -5 },
      { type: "integer", enum: [3, 6] },
      { type: "number", exclusiveMinimum: 0, exclusiveMaximum: 1 },
      { type: "integer", minimum: 7, multipleOf: 5 },
    ];
    for (const schema of schemas) {
      const parametro = naRota(schema);
      expect(rodar(parametro).safeParse(parametro.exemplo).success, `${JSON.stringify(schema)}: ${parametro.exemplo}`).toBe(true);
    }
  });

  test("com pattern, só o exemplo do contrato serve; sem ele, não há palpite", () => {
    const placa = { type: "string", pattern: "^[A-Z]{3}\\d{4}$" };
    expect(naRota(placa).exemplo).toBeNull();
    expect(naRota({ ...placa, example: "ABC1234" }).exemplo).toBe("ABC1234");
    expect(naRota({ ...placa, examples: ["ABC1234"] }).exemplo).toBe("ABC1234");
    expect(naRota(placa, { example: "ABC1234" }).exemplo).toBe("ABC1234");
  });
});
