// Registro das falhas do pós-commit: o mediador engole o erro para não desfazer o COMMIT e o
// repassa ao gancho `onAfterCommitError`. Sem este registro, um evento que outro módulo não aceitou sumiria sem rastro.
import { ProblemError } from "@projeto/core";

const EMAIL_PATTERN = /[^\s@]+@[^\s@]+/g;

/** Uma linha JSON no `stderr`: caso de uso, código (ou nome) do erro e mensagem, sem endereço de e-mail. */
export function logAfterCommitError(
  useCaseName: string,
  error: unknown,
  write: (linha: string) => void = (linha) => console.error(linha),
): void {
  const code = error instanceof ProblemError ? error.code : error instanceof Error ? error.name : "unknown";
  const message = error instanceof Error ? error.message.replace(EMAIL_PATTERN, "[e-mail omitido]") : "Erro desconhecido.";
  write(
    JSON.stringify({
      level: "error",
      message: "Falha no pós-commit; o COMMIT foi mantido",
      useCase: useCaseName,
      errorCode: code,
      errorMessage: message,
    }),
  );
}
