import { aPrincipal, createTestApi } from "@projeto/core/testing";
import { describe, expect, test } from "vitest";
import { Obra } from "../../dominio/obra.ts";
import { InMemoryObraRepository } from "../../infraestrutura/in-memory-obra-repository.ts";
import { registrarVisualizarObraEndpoint } from "./endpoint.ts";
import { criarVisualizarObraHandler } from "./handler.ts";

async function montar() {
  const obras = new InMemoryObraRepository();
  const { props: ddd } = Obra.catalogar({ titulo: "Domain-Driven Design", autores: ["Eric Evans"], assunto: "Arquitetura" });
  await obras.inserir(ddd);
  const { app, mediator, audit } = createTestApi(aPrincipal({ role: "usuario" }));
  registrarVisualizarObraEndpoint(app, mediator, criarVisualizarObraHandler(() => obras));
  return { ddd, audit, visualizar: (id: string) => app.request(`/api/v1/acervo/obras/${id}`) };
}

describe("spec 001 · visualizar-obra", () => {
  test("[2.1] qualquer pessoa logada consulta a obra, e a leitura não gera auditoria", async () => {
    const { ddd, audit, visualizar } = await montar();
    const res = await visualizar(ddd.id);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      id: ddd.id,
      titulo: "Domain-Driven Design",
      autores: ["Eric Evans"],
      assunto: "Arquitetura",
      isbn: null,
      criadoEm: ddd.criadoEm,
    });
    expect(audit.events).toEqual([]);
  });

  test("[2.2] obra que não existe é 404; id que não é UUID é 400", async () => {
    const { visualizar } = await montar();
    const inexistente = await visualizar("0193b2c0-0000-7000-8000-000000000099");
    expect(inexistente.status).toBe(404);
    expect(await inexistente.json()).toMatchObject({ type: "/problems/not-found" });
    expect((await visualizar("abc")).status).toBe(400);
  });
});
