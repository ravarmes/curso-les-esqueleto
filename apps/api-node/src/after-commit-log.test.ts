import { describe, expect, test } from "vitest";
import { ProblemError } from "@projeto/core";
import { logAfterCommitError } from "./after-commit-log.ts";

describe("Registro das falhas do pós-commit", () => {
  const capture = (error: unknown): Record<string, string> => {
    const linhas: string[] = [];
    logAfterCommitError("loja.cobrar", error, (linha) => linhas.push(linha));
    expect(linhas).toHaveLength(1);
    return JSON.parse(linhas[0]!) as Record<string, string>;
  };

  test("ProblemError: grava o caso de uso, o código do problema e a mensagem numa linha JSON", () => {
    const entry = capture(new ProblemError("version-conflict", { detail: "Pedido alterado em paralelo." }));
    expect(entry).toMatchObject({
      level: "error",
      useCase: "loja.cobrar",
      errorCode: "version-conflict",
      errorMessage: "Pedido alterado em paralelo.",
    });
  });

  test("outro erro: grava o nome do erro e tira endereços de e-mail da mensagem", () => {
    const entry = capture(new TypeError("falha ao enviar para ana@exemplo.br"));
    expect(entry.errorCode).toBe("TypeError");
    expect(entry.errorMessage).toBe("falha ao enviar para [e-mail omitido]");
  });

  test("valor lançado que não é Error: código unknown e mensagem genérica", () => {
    expect(capture("texto solto")).toMatchObject({ errorCode: "unknown", errorMessage: "Erro desconhecido." });
  });
});
