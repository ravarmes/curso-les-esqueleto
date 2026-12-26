// O exemplo pela API inteira: login de verdade, contrato, mediador, PostgreSQL e auditoria.
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { type AppDoProjeto, criarApp } from "./app.ts";
import { SENHA_DE_TESTE } from "./contas-de-teste.ts";

describe("spec 001 · acervo pela API", () => {
  let projeto: AppDoProjeto;

  beforeAll(async () => {
    projeto = await criarApp();
  });
  afterAll(() => projeto?.close());

  async function comoConta(email: string) {
    const login = await projeto.app.request("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password: SENHA_DE_TESTE }),
    });
    const { accessToken } = (await login.json()) as { accessToken: string };
    return (caminho: string, corpo?: unknown) =>
      projeto.app.request(caminho, {
        method: corpo ? "POST" : "GET",
        headers: { Authorization: `Bearer ${accessToken}` },
        ...(corpo ? { body: JSON.stringify(corpo) } : {}),
      });
  }

  const DDD = { titulo: "Domain-Driven Design", autores: ["Eric Evans"], assunto: "Arquitetura", isbn: "978-0-321-12521-7" };

  test("[1.1]-[1.3] [2.1] [2.2] o administrador cataloga, e o usuário consulta pelo endereço devolvido", async () => {
    const administrador = await comoConta("administrador@exemplo.br");
    const usuario = await comoConta("usuario@exemplo.br");

    const criada = await administrador("/api/v1/acervo/obras", DDD);
    expect(criada.status).toBe(201);
    const obra = await criada.json();

    const lida = await usuario(criada.headers.get("location")!);
    expect(lida.status).toBe(200);
    expect(await lida.json()).toEqual(obra);

    expect((await administrador("/api/v1/acervo/obras", DDD)).status).toBe(409);
    expect((await administrador("/api/v1/acervo/obras", { ...DDD, isbn: "978-0-321-12521-0" })).status).toBe(400);
    expect((await usuario("/api/v1/acervo/obras/0193b2c0-0000-7000-8000-000000000099")).status).toBe(404);
  });

  test("[1.4] o papel usuario não cataloga", async () => {
    const usuario = await comoConta("usuario@exemplo.br");
    expect((await usuario("/api/v1/acervo/obras", { ...DDD, isbn: null })).status).toBe(403);
  });
});
