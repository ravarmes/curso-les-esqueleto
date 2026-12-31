// A única porta do front para a API. Cuida da sessão, do CSRF e dos erros do contrato (RFC 9457), para as telas só
// tratarem dados e mensagens. Se o seu front é outro projeto, copie esta pasta para ele.
import type { FieldError, Problem } from "@projeto/contract";

// Vazio quando a API serve o front ou o Vite repassa /api: mesmo endereço, e a sessão vai no cookie.
// Com a API em outro endereço, o navegador não manda o cookie, e a sessão vai no header Authorization.
const API = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");
const CHAVE_DO_TOKEN = "token";

/** Um erro que a API declarou no contrato. `codigo` é o que vem depois de `/problems/`. */
export class ApiProblemError extends Error {
  constructor(readonly problem: Problem) {
    super(problem.detail ?? problem.title);
    this.name = "ApiProblemError";
  }

  get codigo(): string {
    return this.problem.type.replace("/problems/", "");
  }

  get campos(): readonly FieldError[] {
    return this.problem.errors ?? [];
  }
}

/** Para o que a API não teria como apontar, como o campo que vai no endereço: vazio, o pedido seria de outra rota. */
export function faltou(campo: string, mensagem: string): ApiProblemError {
  return new ApiProblemError({ type: "/problems/validation-error", title: "Dados inválidos", status: 400, errors: [{ field: campo, message: mensagem }] });
}

let aoPerderASessao: () => void = () => {};
/** O App registra aqui o que fazer quando a sessão vence no meio do uso. */
export function quandoPerderASessao(acao: () => void): void {
  aoPerderASessao = acao;
}

export function guardarToken(token: string | null): void {
  if (!API) return;
  if (token) sessionStorage.setItem(CHAVE_DO_TOKEN, token);
  else sessionStorage.removeItem(CHAVE_DO_TOKEN);
}

export async function chamarApi<T>(metodo: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", caminho: string, corpo?: unknown): Promise<T> {
  const headers = new Headers();
  if (corpo !== undefined) headers.set("Content-Type", "application/json");
  if (API) {
    const token = sessionStorage.getItem(CHAVE_DO_TOKEN);
    if (token) headers.set("Authorization", `Bearer ${token}`);
  } else if (metodo !== "GET") {
    // Só este site consegue ler o cookie do CSRF; devolvê-lo no header prova que o pedido saiu daqui.
    const csrf = /(?:^|;\s*)csrf=([^;]*)/.exec(document.cookie)?.[1];
    if (csrf) headers.set("X-CSRF-Token", decodeURIComponent(csrf));
  }

  let resposta: Response;
  try {
    resposta = await fetch(API + caminho, {
      method: metodo,
      headers,
      ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }),
    });
  } catch {
    throw semContrato(0, "Não foi possível falar com a API. Confira a sua conexão e se a API está no ar.");
  }

  if (resposta.ok) {
    // O contrato pode declarar sucesso sem corpo: 204, ou 201 só com o status.
    const texto = await resposta.text();
    try {
      return (texto === "" ? undefined : JSON.parse(texto)) as T;
    } catch {
      // Quem respondeu foi a hospedagem do front, com a página dela no lugar da API.
      throw foraDoContrato(resposta.status);
    }
  }
  const erro = await lerErro(resposta);
  if (erro.codigo === "unauthenticated" && !caminho.startsWith("/api/v1/auth/")) aoPerderASessao();
  throw erro;
}

async function lerErro(resposta: Response): Promise<ApiProblemError> {
  try {
    const problema = (await resposta.json()) as Partial<Problem> | null;
    if (typeof problema?.type === "string" && typeof problema.title === "string") {
      return new ApiProblemError(problema as Problem);
    }
  } catch {
    // A resposta não é JSON: quem respondeu foi um proxy, e não a API.
  }
  return foraDoContrato(resposta.status);
}

const foraDoContrato = (status: number) => semContrato(status, `A API não respondeu como o contrato prevê (HTTP ${status}). Ela está no ar?`);

function semContrato(status: number, detail: string): ApiProblemError {
  return new ApiProblemError({ type: "/problems/internal-error", title: "Erro interno", status, detail });
}
