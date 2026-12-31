// A camada de API do front, com `fetch`, cookie e sessionStorage de mentira: sem navegador.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { lerFalha } from "../componentes/useEnvio.ts";

const pedidos: { url: string; init: RequestInit & { headers: Headers } }[] = [];
let resposta: () => Response;
const json = (corpo: unknown, status = 200) => () => new Response(JSON.stringify(corpo), { status });

beforeEach(() => {
  pedidos.length = 0;
  resposta = json({ ok: true });
  const guardados = new Map<string, string>();
  vi.stubGlobal("document", { cookie: "outro=1; csrf=abc%3D; mais=2" });
  vi.stubGlobal("sessionStorage", {
    getItem: (k: string) => guardados.get(k) ?? null,
    setItem: (k: string, v: string) => guardados.set(k, v),
    removeItem: (k: string) => guardados.delete(k),
  });
  vi.stubGlobal("fetch", async (url: string, init: RequestInit & { headers: Headers }) => {
    pedidos.push({ url, init });
    return resposta();
  });
  vi.resetModules();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const erroDe = (promessa: Promise<unknown>) =>
  promessa.then(
    () => expect.fail("deveria falhar"),
    (erro: { codigo: string; message: string; campos: unknown }) => erro,
  );

describe("a camada de API do front", () => {
  test("no mesmo endereço, a escrita leva o CSRF do cookie, e a leitura não", async () => {
    const { chamarApi } = await import("./http.ts");
    await chamarApi("POST", "/api/v1/x", { a: 1 });
    await chamarApi("GET", "/api/v1/x");
    expect(pedidos.map((p) => [p.url, p.init.headers.get("X-CSRF-Token")])).toEqual([
      ["/api/v1/x", "abc="],
      ["/api/v1/x", null],
    ]);
    expect(pedidos[0]!.init).toMatchObject({ method: "POST", body: '{"a":1}' });
  });

  test("com VITE_API_URL, usa o endereço dela e manda o token no Authorization", async () => {
    vi.stubEnv("VITE_API_URL", "https://api.exemplo.br/");
    const { chamarApi } = await import("./http.ts");
    const { entrar, sair } = await import("./auth.ts");
    resposta = json({ principal: { userId: "1" }, accessToken: "segredo" });
    await entrar({ email: "a@b.br", password: "x" });
    await chamarApi("POST", "/api/v1/x", {});
    await sair();
    await chamarApi("GET", "/api/v1/x");
    expect(pedidos[1]!.url).toBe("https://api.exemplo.br/api/v1/x");
    expect(pedidos.map((p) => p.init.headers.get("Authorization"))).toEqual([null, "Bearer segredo", "Bearer segredo", null]);
    expect(pedidos[1]!.init.headers.get("X-CSRF-Token")).toBeNull();
  });

  test("o erro do contrato vira ApiProblemError, com o código e os campos", async () => {
    const { chamarApi } = await import("./http.ts");
    const errors = [{ field: "autores.1", message: "não pode ficar vazio" }];
    resposta = json({ type: "/problems/validation-error", title: "Erro de validação", status: 400, detail: "Inválido.", errors }, 400);
    const erro = await erroDe(chamarApi("POST", "/api/v1/x", {}));
    expect(erro).toMatchObject({ codigo: "validation-error", message: "Inválido.", campos: errors });
  });

  test("resposta que não é do contrato e API fora do ar viram uma mensagem que dá para entender", async () => {
    const { chamarApi } = await import("./http.ts");
    resposta = () => new Response("<html>502</html>", { status: 502 });
    expect((await erroDe(chamarApi("GET", "/api/v1/x"))).message).toMatch(/HTTP 502.*no ar/);
    // A hospedagem que só tem o front devolve a página dele, com 200, para qualquer endereço
    resposta = () => new Response("<!doctype html>", { status: 200 });
    expect((await erroDe(chamarApi("GET", "/api/v1/x"))).message).toMatch(/HTTP 200.*no ar/);
    resposta = () => {
      throw new TypeError("Failed to fetch");
    };
    expect((await erroDe(chamarApi("GET", "/api/v1/x"))).message).toMatch(/Não foi possível falar com a API/);
  });

  test("204, ou 201 só com o status, não tem corpo; sessão vencida avisa o App, mas a senha errada do login não", async () => {
    const { chamarApi, quandoPerderASessao } = await import("./http.ts");
    const aviso = vi.fn();
    quandoPerderASessao(aviso);
    resposta = () => new Response(null, { status: 204 });
    expect(await chamarApi("DELETE", "/api/v1/x")).toBeUndefined();
    resposta = () => new Response(null, { status: 201 });
    expect(await chamarApi("POST", "/api/v1/x", {})).toBeUndefined();
    resposta = json({ type: "/problems/unauthenticated", title: "Não autenticado", status: 401 }, 401);
    await erroDe(chamarApi("POST", "/api/v1/auth/login", {}));
    expect(aviso).not.toHaveBeenCalled();
    await erroDe(chamarApi("GET", "/api/v1/x"));
    expect(aviso).toHaveBeenCalledOnce();
  });

  test("a tela recebe o erro no campo dele: validação e erro de negócio; no alto, o que a tela não mostra", async () => {
    const { ApiProblemError } = await import("./http.ts");
    const { lerFalha: ler } = await import("../componentes/useEnvio.ts");
    const problema = { type: "/problems/validation-error", title: "x", status: 400 } as const;
    const comCampos = { ...problema, errors: [{ field: "autores.0", message: "vazio" }, { field: "autores.1", message: "outro" }] };
    expect(ler(new ApiProblemError(comCampos), ["autores"])).toEqual({ campos: { autores: "vazio" }, geral: null });
    expect(ler(new ApiProblemError(comCampos), ["titulo"])).toEqual({ campos: {}, geral: "x autores.0: vazio; autores.1: outro" });
    const conflito = new ApiProblemError({ type: "/problems/version-conflict", title: "Conflito", status: 409 });
    expect(ler(conflito, ["titulo"], { "version-conflict": "titulo" })).toEqual({ campos: { titulo: "Conflito" }, geral: null });
    expect(ler(conflito, ["titulo"])).toEqual({ campos: {}, geral: "Conflito" });
    expect(() => lerFalha(new Error("defeito da tela"), [])).toThrow("defeito da tela");
  });
});
