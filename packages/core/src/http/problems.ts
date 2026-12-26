// Erros RFC 9457 (`application/problem+json`) e validação estrita com Zod. O catálogo de códigos fica em packages/contract.
import { type FieldError, PROBLEM_CATALOG, type Problem, type ProblemCode } from "@projeto/contract";
import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { ZodError, type ZodTypeAny } from "zod";

export interface ProblemOptions {
  readonly detail?: string;
  readonly errors?: readonly FieldError[];
  readonly currentVersion?: number;
  readonly checks?: { readonly database: "up" | "down" };
}

export class ProblemError extends Error {
  readonly code: ProblemCode;
  readonly status: ContentfulStatusCode;
  readonly detail?: string;
  readonly errors?: readonly FieldError[];
  readonly currentVersion?: number;
  readonly checks?: { readonly database: "up" | "down" };

  constructor(code: ProblemCode, options: ProblemOptions = {}) {
    const spec = PROBLEM_CATALOG[code];
    super(options.detail ?? spec.title);
    this.name = "ProblemError";
    this.code = code;
    this.status = spec.status as ContentfulStatusCode;
    this.detail = options.detail;
    this.errors = options.errors;
    this.currentVersion = options.currentVersion;
    this.checks = options.checks;
  }

  toProblem(instance?: string, requestId?: string): Problem {
    const spec = PROBLEM_CATALOG[this.code];
    return {
      type: `/problems/${this.code}`,
      title: spec.title,
      status: this.status,
      ...(this.detail !== undefined ? { detail: this.detail } : {}),
      ...(instance !== undefined ? { instance } : {}),
      ...(requestId !== undefined ? { requestId } : {}),
      ...(this.errors !== undefined ? { errors: this.errors } : {}),
      ...(this.currentVersion !== undefined ? { currentVersion: this.currentVersion } : {}),
      ...(this.checks !== undefined ? { checks: this.checks } : {}),
    };
  }
}

export function problemResponse(c: Context, problem: ProblemError, extraHeaders?: Record<string, string>): Response {
  const requestId = c.get("requestId") as string | undefined;
  const payload = problem.toProblem(c.req.path, requestId);
  return c.json(payload, problem.status, {
    "Content-Type": "application/problem+json; charset=utf-8",
    ...(requestId ? { "X-Request-Id": requestId } : {}),
    ...extraHeaders,
  });
}

export function formatZodErrors(err: ZodError): FieldError[] {
  const fields: FieldError[] = [];
  for (const issue of err.issues) {
    if (issue.code === "unrecognized_keys") {
      for (const key of issue.keys) {
        fields.push({ field: key, message: `campo '${key}' não é permitido` });
      }
      continue;
    }
    const field = issue.path.length > 0 ? issue.path.map(String).join(".") : "body";
    fields.push({ field, message: issue.message });
  }
  return fields;
}

/** Onde há um texto com o caractere nulo, que o PostgreSQL não grava: sem esta conferência, ele viraria um erro 500. */
function camposComNulo(value: unknown, path = ""): string[] {
  if (typeof value === "string") return value.includes("\0") ? [path || "body"] : [];
  if (typeof value !== "object" || value === null) return [];
  return Object.entries(value).flatMap(([key, item]) => camposComNulo(item, path ? `${path}.${key}` : key));
}

export function parseInput<S extends ZodTypeAny>(schema: S, value: unknown): ReturnType<S["parse"]> {
  const comNulo = camposComNulo(value);
  if (comNulo.length > 0) {
    throw new ProblemError("validation-error", {
      detail: "Um ou mais campos enviados são inválidos.",
      errors: comNulo.map((field) => ({ field, message: "tem um caractere que não pode ser gravado" })),
    });
  }
  const result = schema.safeParse(value);
  if (!result.success) {
    const errors = formatZodErrors(result.error);
    throw new ProblemError("validation-error", {
      detail: "Um ou mais campos enviados são inválidos.",
      errors,
    });
  }
  return result.data as ReturnType<S["parse"]>;
}

export async function readJsonBody(c: Context): Promise<unknown> {
  try {
    return await c.req.json();
  } catch {
    throw new ProblemError("validation-error", {
      detail: "O corpo da requisição precisa ser um JSON válido.",
      errors: [{ field: "body", message: "JSON inválido ou vazio" }],
    });
  }
}
