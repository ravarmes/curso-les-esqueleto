// O catálogo de erros da API, no formato RFC 9457 (`application/problem+json`).
// O contrato repete os códigos em contracts/openapi/components/problems.yaml, e um teste compara os dois.

interface EspecificacaoDoProblema {
  readonly status: number;
  readonly title: string;
}

/** Os erros que o núcleo usa. Não remova nenhum. */
const PROBLEMAS_DO_NUCLEO = {
  "validation-error": { status: 400, title: "Erro de validação" },
  unauthenticated: { status: 401, title: "Não autenticado" },
  forbidden: { status: 403, title: "Acesso negado" },
  "csrf-invalid": { status: 403, title: "Token CSRF inválido ou ausente" },
  "not-found": { status: 404, title: "Recurso não encontrado" },
  "version-conflict": { status: 409, title: "Outra pessoa mudou isto enquanto você gravava. Abra de novo e confira" },
  "email-ja-cadastrado": { status: 409, title: "E-mail já cadastrado" },
  "service-unavailable": { status: 503, title: "Serviço indisponível" },
  "internal-error": { status: 500, title: "Erro interno" },
} as const satisfies Record<string, EspecificacaoDoProblema>;

/** Os erros do seu sistema: um para cada recusa das regras RN-nn, com o nome do negócio em português. */
const PROBLEMAS_DO_PROJETO = {
  // [exemplo:inicio]
  "isbn-ja-cadastrado": { status: 409, title: "ISBN já cadastrado" },
  // [exemplo:fim]
} as const satisfies Record<string, EspecificacaoDoProblema>;

export type ProblemCode = keyof typeof PROBLEMAS_DO_NUCLEO | keyof typeof PROBLEMAS_DO_PROJETO;
export type ProblemType = `/problems/${ProblemCode}`;

export const PROBLEM_CATALOG: Readonly<Record<ProblemCode, EspecificacaoDoProblema>> = {
  ...PROBLEMAS_DO_NUCLEO,
  ...PROBLEMAS_DO_PROJETO,
};

export const PROBLEM_CODES = Object.keys(PROBLEM_CATALOG) as readonly ProblemCode[];

export interface FieldError {
  readonly field: string;
  readonly message: string;
}

export interface Problem {
  readonly type: ProblemType;
  readonly title: string;
  readonly status: number;
  readonly detail?: string;
  readonly instance?: string;
  readonly requestId?: string;
  readonly errors?: readonly FieldError[];
  readonly currentVersion?: number;
  readonly checks?: { readonly database: "up" | "down" };
}
