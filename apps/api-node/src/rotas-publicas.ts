// As rotas de /api que dispensam login. Toda rota fora desta lista exige uma sessão.
// Acrescente aqui o que o contrato marca com `security: []`. O caminho é escrito como no endpoint, com `:id` e não `{id}`.
import type { Context } from "hono";
import { matchedRoutes } from "hono/route";

export const ROTAS_PUBLICAS: readonly { readonly metodo: string; readonly caminho: string }[] = [
  { metodo: "POST", caminho: "/api/v1/auth/login" },
];

/** Pergunta ao Hono que rota vai atender o pedido, em vez de comparar endereços: `/produtos/novo` não passa por `/produtos/:id`. */
export function ehRotaPublica(c: Context, publicas = ROTAS_PUBLICAS): boolean {
  const rota = matchedRoutes(c).find(({ method }) => method !== "ALL");
  return rota !== undefined && publicas.some((p) => p.metodo === rota.method && p.caminho === rota.path);
}
