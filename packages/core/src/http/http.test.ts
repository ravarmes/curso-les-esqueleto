import { Hono } from "hono";
import { describe, expect, test, vi } from "vitest";
import { z } from "zod";
import { type AppVariables, createApiRouter, installErrorHandlers, requestIdMiddleware } from "./middleware.ts";
import { parseInput, ProblemError, readJsonBody } from "./problems.ts";

const Esquema = z.object({ cliente: z.object({ nome: z.string().min(2, "nome curto") }) }).strict();

function app(): Hono<{ Variables: AppVariables }> {
  const router = createApiRouter();
  installErrorHandlers(router);
  router.use("*", requestIdMiddleware());
  router.post("/clientes", async (c) => c.json(parseInput(Esquema, await readJsonBody(c)), 201));
  router.get("/conflito", () => {
    throw new ProblemError("version-conflict", { currentVersion: 3 });
  });
  router.get("/quebra", () => {
    throw new Error("detalhe interno");
  });
  return router;
}

const post = (body: string) => app().request("/clientes", { method: "POST", body, headers: { "X-Request-Id": "r-1" } });

describe("erros no formato RFC 9457", () => {
  test("o corpo inválido diz cada campo, inclusive o que o contrato não declara", async () => {
    const res = await post(JSON.stringify({ cliente: { nome: "A" }, extra: 1 }));
    expect(res.status).toBe(400);
    expect(res.headers.get("content-type")).toBe("application/problem+json; charset=utf-8");
    expect(res.headers.get("x-request-id")).toBe("r-1");
    expect(await res.json()).toEqual({
      type: "/problems/validation-error",
      title: "Erro de validação",
      status: 400,
      detail: "Um ou mais campos enviados são inválidos.",
      instance: "/clientes",
      requestId: "r-1",
      errors: [
        { field: "cliente.nome", message: "nome curto" },
        { field: "extra", message: "campo 'extra' não é permitido" },
      ],
    });
  });

  test("JSON quebrado e texto com o caractere nulo, que o PostgreSQL não grava, são 400, e não 500", async () => {
    const errosDe = async (corpo: string) => {
      const res = await post(corpo);
      expect(res.status).toBe(400);
      return ((await res.json()) as { errors: unknown }).errors;
    };
    expect(await errosDe("{quebrado")).toEqual([{ field: "body", message: "JSON inválido ou vazio" }]);
    expect(await errosDe(JSON.stringify({ cliente: { nome: "An\0a" } }))).toEqual([
      { field: "cliente.nome", message: "tem um caractere que não pode ser gravado" },
    ]);
  });

  test("o campo que falta, sem mensagem escrita no contrato, é explicado em português", async () => {
    const { errors } = (await (await post(JSON.stringify({ cliente: {} }))).json()) as { errors: { field: string; message: string }[] };
    expect(errors).toEqual([{ field: "cliente.nome", message: expect.stringContaining("Entrada inválida") }]);
  });

  test("rota que não existe é 404, e o conflito leva a versão atual", async () => {
    expect((await app().request("/nada")).status).toBe(404);
    expect(await (await app().request("/conflito")).json()).toMatchObject({ status: 409, currentVersion: 3 });
  });

  test("erro inesperado é 500 sem vazar o detalhe, que fica no log", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const res = await app().request("/quebra");
    expect(res.status).toBe(500);
    expect(await res.text()).not.toContain("detalhe interno");
    expect(String(log.mock.calls[0]?.[0])).toContain("detalhe interno");
    log.mockRestore();
  });

  test("X-Request-Id malformado é trocado por um novo", async () => {
    const res = await app().request("/nada", { headers: { "X-Request-Id": "a b;c" } });
    expect(res.headers.get("x-request-id")).toMatch(/^[0-9a-f-]{36}$/);
  });
});
