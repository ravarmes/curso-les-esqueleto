// A API montada como em `npm run dev`, chamada sem abrir porta: login, sessão, CSRF, erros, CORS e o front.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { type AppDoProjeto, criarApp } from "./app.ts";
import { CONTAS_DE_TESTE } from "./contas-de-teste.ts";
import { ROTAS_PUBLICAS } from "./rotas-publicas.ts";

const { email: EMAIL, password: SENHA, role: PAPEL } = CONTAS_DE_TESTE[0]!;
const FRONT = "https://meu-front.github.io";
let projeto: AppDoProjeto;
let pastaDoFront: string;

beforeAll(async () => {
  pastaDoFront = mkdtempSync(join(tmpdir(), "front-"));
  writeFileSync(join(pastaDoFront, "index.html"), "<!doctype html><title>Front</title>");
  writeFileSync(join(pastaDoFront, "app.js"), "console.log('front')");
  projeto = await criarApp({ pastaDoFront, origensPermitidas: [FRONT] });
});
afterAll(async () => {
  await projeto?.close();
  rmSync(pastaDoFront, { recursive: true, force: true });
});

const pedir = (caminho: string, init?: RequestInit) => projeto.app.request(caminho, init);

async function entrar(headers: Record<string, string> = {}) {
  const res = await pedir("/api/v1/auth/login", {
    method: "POST",
    headers,
    body: JSON.stringify({ email: EMAIL, password: SENHA }),
  });
  const recebidos = res.headers.getSetCookie();
  const cookie = recebidos.map((c) => c.split(";")[0]).join("; ");
  const csrf = /csrf=([^;]+)/.exec(cookie)?.[1] ?? "";
  return { res, recebidos, cookie, csrf, corpo: (await res.json()) as { accessToken: string } };
}

describe("login e sessão", () => {
  test("login, quem sou eu e logout com o cookie", async () => {
    const { res, recebidos, cookie, csrf } = await entrar();
    expect(res.status).toBe(200);
    expect(recebidos.find((c) => c.startsWith("sessao="))).toMatch(/HttpOnly/);
    expect(recebidos.find((c) => c.startsWith("csrf="))).not.toMatch(/HttpOnly/);
    expect(recebidos.join()).not.toMatch(/Secure/);

    const eu = await pedir("/api/v1/auth/me", { headers: { Cookie: cookie } });
    expect(await eu.json()).toMatchObject({ email: EMAIL, role: PAPEL });

    const saiu = await pedir("/api/v1/auth/logout", { method: "POST", headers: { Cookie: cookie, "X-CSRF-Token": csrf } });
    expect(saiu.status).toBe(200);
    expect((await pedir("/api/v1/auth/me", { headers: { Cookie: cookie } })).status).toBe(401);
  });

  test("com cookie, escrita sem o header do CSRF é 403; com Bearer, o CSRF é dispensado", async () => {
    const { cookie, corpo } = await entrar();
    const semCsrf = await pedir("/api/v1/auth/logout", { method: "POST", headers: { Cookie: cookie } });
    expect(semCsrf.status).toBe(403);
    expect(await semCsrf.json()).toMatchObject({ type: "/problems/csrf-invalid" });
    const bearer = { Authorization: `Bearer ${corpo.accessToken}` };
    expect((await pedir("/api/v1/auth/logout", { method: "POST", headers: bearer })).status).toBe(200);
  });

  test("atrás do proxy da hospedagem, com X-Forwarded-Proto https, o cookie sai Secure", async () => {
    const { recebidos } = await entrar({ "X-Forwarded-Proto": "https" });
    expect(recebidos).toHaveLength(2);
    for (const cookie of recebidos) expect(cookie).toMatch(/Secure/);
  });

  test("senha errada é 401, e campo que o contrato não declara é 400", async () => {
    const entrarCom = (corpo: object) => pedir("/api/v1/auth/login", { method: "POST", body: JSON.stringify(corpo) });
    expect((await entrarCom({ email: EMAIL, password: "errada" })).status).toBe(401);
    const extra = await entrarCom({ email: EMAIL, password: SENHA, papel: PAPEL });
    expect(extra.status).toBe(400);
    expect(await extra.json()).toMatchObject({ type: "/problems/validation-error", errors: [{ field: "papel" }] });
  });
});

describe("rotas", () => {
  test("toda rota de /api fora da lista de rotas públicas exige login", async () => {
    const rotas = projeto.app.routes.filter((r) => r.path.startsWith("/api/") && r.method !== "ALL");
    expect(rotas.length).toBeGreaterThan(ROTAS_PUBLICAS.length);
    for (const { method, path } of rotas) {
      if (ROTAS_PUBLICAS.some((p) => p.metodo === method && p.caminho === path)) continue;
      const res = await pedir(path.replace(/:\w+/g, "x"), { method });
      expect(res.status, `${method} ${path}`).toBe(401);
    }
  });

  test("nenhuma rota fica encoberta por outra: o Hono atende pela primeira registrada que serve", () => {
    const rotas = projeto.app.routes.filter((r) => r.method !== "ALL");
    const serve = (primeira: string, segunda: string) => {
      const [a, b] = [primeira.split("/"), segunda.split("/")];
      return a.length === b.length && a.every((parte, i) => parte === b[i] || parte.startsWith(":"));
    };
    const encobertas = rotas.flatMap((rota, i) => {
      const antes = rotas.slice(0, i).find((r) => r.method === rota.method && r.path !== rota.path && serve(r.path, rota.path));
      return antes ? [`${rota.method} ${rota.path} nunca é atendida: registre-a, no module.ts, antes de ${antes.path}`] : [];
    });
    expect(encobertas).toEqual([]);
  });

  test("as sondas respondem sem login, e a de prontidão confere o banco", async () => {
    expect(await (await pedir("/health/live")).json()).toEqual({ status: "live" });
    expect(await (await pedir("/health/ready")).json()).toEqual({ status: "ready", checks: { database: "up" } });
  });

  test("rota de /api que não existe é 404 em problem+json, com o X-Request-Id no corpo e no header", async () => {
    const { corpo } = await entrar();
    const headers = { Authorization: `Bearer ${corpo.accessToken}`, "X-Request-Id": "pedido-42" };
    const res = await pedir("/api/v1/nao-existe", { headers });
    expect(res.status).toBe(404);
    expect(res.headers.get("content-type")).toMatch(/application\/problem\+json/);
    expect(res.headers.get("x-request-id")).toBe("pedido-42");
    expect(await res.json()).toMatchObject({ type: "/problems/not-found", requestId: "pedido-42" });
  });
});

describe("o front no mesmo endereço", () => {
  test("serve os arquivos, e o index.html nas rotas de tela", async () => {
    for (const tela of ["/", "/pedidos/42", "/apiario"]) {
      const res = await pedir(tela);
      expect(res.status, tela).toBe(200);
      expect(await res.text(), tela).toContain("<title>Front</title>");
    }
    const js = await pedir("/app.js");
    expect(js.headers.get("content-type")).toMatch(/javascript/);
    expect(await js.text()).toContain("front");
  });

  test("arquivo que falta é 404, e não a página do front; e nada sai de fora da pasta", async () => {
    expect((await pedir("/faltou.js")).status).toBe(404);
    expect((await pedir("/health/nada")).status).toBe(404);
    expect((await pedir("/..%2f..%2fpackage.json")).status).toBe(404);
  });
});

describe("o front em outro endereço", () => {
  test("o CORS só responde às origens configuradas, e deixa o Bearer passar", async () => {
    const preflight = (origem: string) =>
      pedir("/api/v1/auth/me", {
        method: "OPTIONS",
        headers: {
          Origin: origem,
          "Access-Control-Request-Method": "GET",
          "Access-Control-Request-Headers": "Authorization",
        },
      });
    const aceita = await preflight(FRONT);
    expect(aceita.headers.get("access-control-allow-origin")).toBe(FRONT);
    expect(aceita.headers.get("access-control-allow-headers")).toMatch(/Authorization/);
    expect((await preflight("https://outro.example")).headers.get("access-control-allow-origin")).toBeNull();
  });

  test("a resposta de erro também leva o CORS, senão o front não consegue ler o problema", async () => {
    const res = await pedir("/api/v1/auth/me", { headers: { Origin: FRONT } });
    expect(res.status).toBe(401);
    expect(res.headers.get("access-control-allow-origin")).toBe(FRONT);
  });
});
