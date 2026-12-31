// @vitest-environment jsdom
import type { Pagina } from "@projeto/contract";
import { expect, test } from "vitest";
import { apiDeMentira } from "../testing/api.ts";
import { todasAsPaginas } from "./paginas.ts";

test("a consulta com mais de uma página vem inteira, na ordem", async () => {
  const api = apiDeMentira();
  api.responde<Pagina<number>>("GET", "/api/v1/pecas?limit=100", { itens: [1, 2], nextCursor: "a b" });
  api.responde<Pagina<number>>("GET", "/api/v1/pecas?limit=100&cursor=a%20b", { itens: [3], nextCursor: null });
  expect(await todasAsPaginas<number>("/api/v1/pecas")).toEqual([1, 2, 3]);
});

test("o filtro que já está no caminho continua valendo", async () => {
  apiDeMentira().responde<Pagina<number>>("GET", "/api/v1/exemplares?situacao=disponivel&limit=100", { itens: [1], nextCursor: null });
  expect(await todasAsPaginas<number>("/api/v1/exemplares?situacao=disponivel")).toEqual([1]);
});

test("a API que não lê o cursor é acusada, em vez de a tela pedir para sempre", async () => {
  const api = apiDeMentira();
  api.responde<Pagina<number>>("GET", "/api/v1/pecas?limit=100", { itens: [1], nextCursor: "x" });
  api.responde<Pagina<number>>("GET", "/api/v1/pecas?limit=100&cursor=x", { itens: [1], nextCursor: "x" });
  await expect(todasAsPaginas("/api/v1/pecas")).rejects.toThrow(/mesma página duas vezes/);
});
