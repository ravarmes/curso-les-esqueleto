// O núcleo do projeto. Não edite esta pasta: a correção de um defeito troca packages/core inteira (docs/nucleo.md).
export { writeAuditEvents, type AuditEventInput } from "./audit/audit.ts";
export { AUTH_SCOPE, criarConta, removerConta, type NovaConta } from "./auth/accounts.ts";
export {
  CSRF_COOKIE_NAME,
  DatabaseAuthenticator,
  SESSION_COOKIE_NAME,
  SESSION_TTL_HOURS,
  type SessionCreationResult,
} from "./auth/authenticator.ts";
export { decodeCursor, encodeCursor, toPage, type PageResult } from "./cursor.ts";
export { createManagedDatabase, isPGliteUrl, type AnyDatabase, type ManagedDatabase } from "./db/database.ts";
export { openMigratedDatabase } from "./db/migrator/migrator.ts";
export { assertScope, isPlainIdentifier, runInUnitOfWork, typed, type ModuleScope, type UnitOfWorkOptions } from "./db/unit-of-work.ts";
export {
  createApiRouter,
  createAuthAndCsrfMiddleware,
  installErrorHandlers,
  principalOf,
  requestIdMiddleware,
  requirePrincipal,
  type ApiRouter,
  type AppVariables,
} from "./http/middleware.ts";
export {
  formatZodErrors,
  parseInput,
  ProblemError,
  problemResponse,
  readJsonBody,
  type ProblemOptions,
} from "./http/problems.ts";
export { newUuidV7 } from "./ids.ts";
export { containsText, forSearch } from "./search.ts";
export {
  Mediator,
  type AfterCommitAction,
  type CompensateContext,
  type HandlerContext,
  type MediatorDeps,
  type PrepareContext,
  type ScopedReader,
  type SendOptions,
  type UnitOfWorkRunner,
  type UseCase,
} from "./mediator/mediator.ts";
