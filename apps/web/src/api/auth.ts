import type { LoginRequest, LoginResult, Principal } from "@projeto/contract";
import { ApiProblemError, chamarApi, guardarToken } from "./http.ts";

export async function entrar(dados: LoginRequest): Promise<Principal> {
  const { principal, accessToken } = await chamarApi<LoginResult>("POST", "/api/v1/auth/login", dados);
  guardarToken(accessToken);
  return principal;
}

/** Quem está logado, ou `null` se ninguém estiver. */
export async function quemSou(): Promise<Principal | null> {
  try {
    return await chamarApi<Principal>("GET", "/api/v1/auth/me");
  } catch (erro) {
    if (erro instanceof ApiProblemError && erro.codigo === "unauthenticated") return null;
    throw erro;
  }
}

export async function sair(): Promise<void> {
  await chamarApi("POST", "/api/v1/auth/logout").catch((erro: unknown) => {
    // Sessão que já venceu: para quem quer sair, dá no mesmo.
    if (!(erro instanceof ApiProblemError && erro.codigo === "unauthenticated")) throw erro;
  });
  guardarToken(null);
}
