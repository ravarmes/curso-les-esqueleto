// A API de mentira dos testes de tela. A tela de verdade roda aqui dentro, com o `src/api/` de verdade: só a rede é trocada.
// Importe este arquivo em todo teste de tela, mesmo no que não usa a rede: é ele que limpa a página entre um teste e outro.
import { type FieldError, PROBLEM_CATALOG, type ProblemCode } from "@projeto/contract";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";

export interface Pedido {
  readonly metodo: string;
  readonly caminho: string;
  readonly corpo: unknown;
}

/** Os pedidos que a tela fez e o teste não previu. A tela os mostraria como um erro qualquer, e o teste poderia passar sem provar nada. */
const naoPrevistos: string[] = [];

// Sem o `apiDeMentira()`, todo pedido é um que o teste não previu.
beforeEach(() => void apiDeMentira());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  const pedidos = naoPrevistos.splice(0);
  if (pedidos.length > 0) throw new Error(`A tela fez um pedido, e o teste não disse o que a API responde: ${pedidos.join("; ")}`);
});

/** Troca a rede deste teste. Diga o que cada operação responde e confira em `pedidos` o que a tela mandou. */
export function apiDeMentira() {
  const pedidos: Pedido[] = [];
  const respostas = new Map<string, () => Response | Promise<Response>>();

  vi.stubGlobal("fetch", async (caminho: string, { method: metodo, body }: { method: string; body?: string }) => {
    pedidos.push({ metodo, caminho, corpo: body === undefined ? undefined : JSON.parse(body) });
    const resposta = respostas.get(`${metodo} ${caminho}`);
    if (resposta) return resposta();
    naoPrevistos.push(`${metodo} ${caminho}`);
    return problema("internal-error", {});
  });

  function segurar(metodo: string, caminho: string, resposta: () => Response): () => void {
    let soltar = () => {};
    const espera = new Promise<void>((resolver) => (soltar = resolver));
    respostas.set(`${metodo} ${caminho}`, () => espera.then(resposta));
    return () => soltar();
  }

  return {
    pedidos,
    /** `responde<Principal>("GET", "/api/v1/auth/me", principal)`: o tipo é o do contrato, e sem ele não compila. Sem corpo, é um 204. */
    responde<T = never>(metodo: string, caminho: string, corpo?: NoInfer<T>, status = corpo === undefined ? 204 : 200) {
      respostas.set(`${metodo} ${caminho}`, () => new Response(corpo === undefined ? null : JSON.stringify(corpo), { status }));
    },
    /** A recusa que o contrato declara. O status e o título saem do catálogo de erros. */
    recusa(metodo: string, caminho: string, codigo: ProblemCode, mais: { detail?: string; errors?: readonly FieldError[] } = {}) {
      respostas.set(`${metodo} ${caminho}`, () => problema(codigo, mais));
    },
    /** A resposta que não chega até o teste mandar: serve para ver a tela enquanto espera. */
    segura<T = never>(metodo: string, caminho: string, corpo: NoInfer<T>): () => void {
      return segurar(metodo, caminho, () => new Response(JSON.stringify(corpo), { status: 200 }));
    },
    /** A recusa que chega atrasada, quando a pessoa já está em outra coisa. */
    seguraRecusa(metodo: string, caminho: string, codigo: ProblemCode, mais: { detail?: string; errors?: readonly FieldError[] } = {}): () => void {
      return segurar(metodo, caminho, () => problema(codigo, mais));
    },
  };
}

function problema(codigo: ProblemCode, mais: { detail?: string; errors?: readonly FieldError[] }): Response {
  const { status, title } = PROBLEM_CATALOG[codigo];
  const corpo = { type: `/problems/${codigo}`, title, status, ...mais };
  return new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/problem+json" } });
}
