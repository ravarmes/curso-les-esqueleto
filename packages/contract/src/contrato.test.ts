// O contrato existe em dois lugares: o OpenAPI, que o front e o agente leem, e os esquemas Zod, que o código usa.
// Estes testes param a suíte quando um muda sem o outro.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";
import { LoginRequestSchema, PAPEIS, PROBLEM_CATALOG, PROBLEM_CODES } from "./index.ts";

const COMPONENTES = resolve(import.meta.dirname, "../../../contracts/openapi/components");
const ler = (arquivo: string): string => readFileSync(resolve(COMPONENTES, arquivo), "utf8");

describe("contrato: OpenAPI e Zod dizem a mesma coisa", () => {
  test("os códigos de problems.yaml são os do PROBLEM_CATALOG", () => {
    const doYaml = [...ler("problems.yaml").matchAll(/^\s+- \/problems\/([a-z0-9-]+)\s*$/gm)].map((m) => m[1]!);
    expect(doYaml.sort()).toEqual([...PROBLEM_CODES].sort());
  });

  test("todo código do catálogo tem status de erro e título", () => {
    for (const [codigo, { status, title }] of Object.entries(PROBLEM_CATALOG)) {
      expect(status, codigo).toBeGreaterThanOrEqual(400);
      expect(title.length, codigo).toBeGreaterThan(3);
      expect(codigo).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    }
  });

  test("os papéis do schemas.yaml são os de papeis.ts", () => {
    const lista = /^Role:[\s\S]*?enum: \[([^\]]+)\]/m.exec(ler("schemas.yaml"))?.[1] ?? "";
    expect(lista.split(",").map((p) => p.trim())).toEqual([...PAPEIS]);
  });

  test("todo corpo de escrita recusa campo que o contrato não declara", () => {
    const corpo = { email: " ana@exemplo.br ", password: "senha-de-teste" };
    expect(LoginRequestSchema.parse(corpo).email).toBe("ana@exemplo.br");
    expect(LoginRequestSchema.safeParse({ ...corpo, papel: "administrador" }).success).toBe(false);
    expect(LoginRequestSchema.safeParse({ email: corpo.email }).success).toBe(false);
  });
});
