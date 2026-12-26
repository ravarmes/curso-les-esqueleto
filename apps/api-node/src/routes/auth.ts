// Login, logout e quem está logado (contracts/openapi/paths/auth.yaml).
import { LoginRequestSchema, type LoginResult } from "@projeto/contract";
import {
  type ApiRouter,
  CSRF_COOKIE_NAME,
  type DatabaseAuthenticator,
  parseInput,
  readJsonBody,
  requirePrincipal,
  SESSION_COOKIE_NAME,
  SESSION_TTL_HOURS,
} from "@projeto/core";
import type { Context } from "hono";
import { deleteCookie, setCookie } from "hono/cookie";

/** A hospedagem recebe em HTTPS e repassa à API em HTTP: quem diz o protocolo original é o header do proxy. */
function chegouPorHttps(c: Context): boolean {
  const doProxy = c.req.header("X-Forwarded-Proto")?.split(",")[0]?.trim();
  return doProxy ? doProxy === "https" : c.req.url.startsWith("https://");
}

export function registerAuthRoutes(app: ApiRouter, authenticator: DatabaseAuthenticator): void {
  app.post("/api/v1/auth/login", async (c) => {
    const { email, password } = parseInput(LoginRequestSchema, await readJsonBody(c));
    const session = await authenticator.login(email, password, c.get("requestId"));

    const cookie = {
      path: "/",
      sameSite: "Lax",
      secure: chegouPorHttps(c),
      maxAge: SESSION_TTL_HOURS * 3600,
    } as const;
    setCookie(c, SESSION_COOKIE_NAME, session.sessionId, { ...cookie, httpOnly: true });
    // O front lê este cookie e o devolve no header X-CSRF-Token: outro site não consegue lê-lo.
    setCookie(c, CSRF_COOKIE_NAME, session.csrfToken, { ...cookie, httpOnly: false });

    const result: LoginResult = { principal: session.principal, accessToken: session.sessionId };
    return c.json(result, 200, { "Cache-Control": "no-store" });
  });

  app.post("/api/v1/auth/logout", async (c) => {
    const sessionId = c.get("sessionId");
    if (sessionId) await authenticator.logout(sessionId, requirePrincipal(c), c.get("requestId"));
    deleteCookie(c, SESSION_COOKIE_NAME, { path: "/" });
    deleteCookie(c, CSRF_COOKIE_NAME, { path: "/" });
    return c.json({ ok: true });
  });

  app.get("/api/v1/auth/me", (c) => c.json(requirePrincipal(c), 200, { "Cache-Control": "no-store" }));
}
