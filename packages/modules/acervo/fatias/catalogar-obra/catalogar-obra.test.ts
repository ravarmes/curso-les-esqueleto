import type { Principal } from "@projeto/contract";
import { aPrincipal, createTestApi } from "@projeto/core/testing";
import { describe, expect, test } from "vitest";
import { InMemoryObraRepository } from "../../infraestrutura/in-memory-obra-repository.ts";
import { registrarCatalogarObraEndpoint } from "./endpoint.ts";
import { criarCatalogarObraHandler } from "./handler.ts";

const DDD = { titulo: "Domain-Driven Design", autores: ["Eric Evans"], assunto: "Arquitetura", isbn: "978-0-321-12521-7" };

const ANA = aPrincipal({ role: "administrador" });

/** A fatia inteira, da rota ao repositório, sem banco: o repositório é o de memória. `montar(null)` é quem não entrou. */
function montar(principal: Principal | null = ANA) {
  const obras = new InMemoryObraRepository();
  const { app, mediator, audit } = createTestApi(principal);
  registrarCatalogarObraEndpoint(app, mediator, criarCatalogarObraHandler(() => obras));
  const catalogar = (corpo: unknown) =>
    app.request("/api/v1/acervo/obras", { method: "POST", body: JSON.stringify(corpo) });
  return { catalogar, obras, audit };
}

describe("spec 001 · catalogar-obra", () => {
  test("[1.1] cataloga, devolve 201 com o endereço da obra e registra quem fez", async () => {
    const { catalogar, obras, audit } = montar();
    const res = await catalogar(DDD);
    expect(res.status).toBe(201);
    const obra = (await res.json()) as { id: string; isbn: string };
    expect(obra).toMatchObject({ titulo: "Domain-Driven Design", isbn: "9780321125217" });
    expect(res.headers.get("location")).toBe(`/api/v1/acervo/obras/${obra.id}`);
    expect(await obras.buscarPorId(obra.id)).not.toBeNull();
    expect(audit.events).toEqual([
      expect.objectContaining({ action: "obra.catalogada", resourceId: obra.id, actorId: ANA.userId }),
    ]);
  });

  test("[1.2] ISBN inválido, campo que falta e campo que o contrato não declara são 400, e nada é gravado", async () => {
    const { catalogar, obras } = montar();
    const casos = [
      { corpo: { ...DDD, isbn: "978-0-321-12521-0" }, campo: "isbn" },
      { corpo: { ...DDD, autores: [] }, campo: "autores" },
      { corpo: { ...DDD, preco: 10 }, campo: "preco" },
    ];
    for (const { corpo, campo } of casos) {
      const res = await catalogar(corpo);
      expect(res.status, campo).toBe(400);
      expect(await res.json()).toMatchObject({ type: "/problems/validation-error", errors: [{ field: campo }] });
    }
    expect(obras.quantidade).toBe(0);
  });

  test("[1.3] o mesmo ISBN, escrito de outro jeito, é 409; duas obras sem ISBN podem", async () => {
    const { catalogar } = montar();
    await catalogar(DDD);
    const repetida = await catalogar({ ...DDD, titulo: "Outra edição", isbn: "9780321125217" });
    expect(repetida.status).toBe(409);
    expect(await repetida.json()).toMatchObject({ type: "/problems/isbn-ja-cadastrado" });
    expect((await catalogar({ ...DDD, isbn: null })).status).toBe(201);
    expect((await catalogar({ ...DDD, isbn: null })).status).toBe(201);
  });

  test("[1.4] quem não é administrador recebe 403, e a tentativa fica na auditoria", async () => {
    const { catalogar, obras, audit } = montar(aPrincipal({ role: "usuario" }));
    const res = await catalogar(DDD);
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ type: "/problems/forbidden" });
    expect(obras.quantidade).toBe(0);
    expect(audit.events).toEqual([expect.objectContaining({ action: "authz.denied", result: "negado" })]);
  });

  test("quem não entrou recebe 401", async () => {
    expect((await montar(null).catalogar(DDD)).status).toBe(401);
  });
});
