// Dublês para testar uma fatia sem banco: quem está logado, o mediador e a API em memória e o gravador da auditoria.
import type { Principal } from "@projeto/contract";
import type { Kysely } from "kysely";
import type { AuditEventInput } from "../audit/audit.ts";
import { type ApiRouter, createApiRouter, installErrorHandlers, requestIdMiddleware } from "../http/middleware.ts";
import { Mediator } from "../mediator/mediator.ts";

export function aPrincipal(overrides: Partial<Principal> = {}): Principal {
  return {
    userId: "0193b2c0-0000-7000-8000-000000000010",
    role: "administrador",
    displayName: "Ana de Teste",
    email: "ana@exemplo.br",
    ...overrides,
  };
}

export class InMemoryAuditRecorder {
  readonly events: AuditEventInput[] = [];

  record = async (_trx: Kysely<unknown>, events: readonly AuditEventInput[]): Promise<void> => {
    this.events.push(...events);
  };
}

export function createInMemoryMediator(auditRecorder = new InMemoryAuditRecorder()): {
  mediator: Mediator;
  audit: InMemoryAuditRecorder;
} {
  const fakeTrx = {} as Kysely<unknown>;
  const mediator = new Mediator({
    runUnitOfWork: async (_scope, fn) => fn(fakeTrx),
    writeAudit: auditRecorder.record,
  });
  return { mediator, audit: auditRecorder };
}

/** Uma API só com a sessão já resolvida: a fatia registra a rota nela, e o teste confere status e corpo. */
export function createTestApi(principal: Principal | undefined = aPrincipal()): {
  app: ApiRouter;
  mediator: Mediator;
  audit: InMemoryAuditRecorder;
} {
  const app = createApiRouter();
  installErrorHandlers(app);
  app.use("*", requestIdMiddleware());
  app.use("*", async (c, next) => {
    if (principal) c.set("principal", principal);
    await next();
  });
  return { app, ...createInMemoryMediator() };
}
