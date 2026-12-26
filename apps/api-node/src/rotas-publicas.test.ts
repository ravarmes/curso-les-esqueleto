import { Hono } from "hono";
import { describe, expect, test } from "vitest";
import { ehRotaPublica } from "./rotas-publicas.ts";

describe("rotas públicas", () => {
  const publicas = [{ metodo: "GET", caminho: "/api/v1/produtos/:id" }];
  const app = new Hono();
  app.use("*", async (_c, next) => next());
  app.use("/api/*", async (c, next) => (ehRotaPublica(c, publicas) ? next() : c.text("login", 401)));
  app.get("/api/v1/produtos/relatorio", (c) => c.text("relatório"));
  app.get("/api/v1/produtos/:id", (c) => c.text("produto"));
  app.delete("/api/v1/produtos/:id", (c) => c.text("apagado"));

  test("vale para a rota com parâmetro, e só para o método declarado", async () => {
    expect((await app.request("/api/v1/produtos/42")).status).toBe(200);
    expect((await app.request("/api/v1/produtos/42", { method: "DELETE" })).status).toBe(401);
  });

  test("rota vizinha, que o endereço da pública também cobriria, continua exigindo login", async () => {
    expect((await app.request("/api/v1/produtos/relatorio")).status).toBe(401);
    expect((await app.request("/api/v1/nao-existe")).status).toBe(401);
  });
});
