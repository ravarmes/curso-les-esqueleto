// Unidade de trabalho com fronteira de módulo no PostgreSQL (ADR-0016, ADR-0022 da biblioteca).
import { AsyncLocalStorage } from "node:async_hooks";
import { type Kysely, sql, type Transaction } from "kysely";
import type { AnyDatabase } from "./database.ts";

export interface ModuleScope {
  readonly role: string;
  readonly searchPath: string;
}

export interface UnitOfWorkOptions {
  readonly readOnly?: boolean;
}

export function isPlainIdentifier(value: string): boolean {
  return /^[a-z_][a-z0-9_]*$/.test(value);
}

export function assertScope(scope: ModuleScope): void {
  if (!isPlainIdentifier(scope.role)) {
    throw new Error(`role de módulo inválida: ${JSON.stringify(scope.role)}`);
  }
  if (!scope.searchPath.split(",").every((s) => isPlainIdentifier(s.trim()))) {
    throw new Error(`search_path inválido: ${JSON.stringify(scope.searchPath)}`);
  }
}

/** O módulo cuja transação está aberta neste pedido. */
const emAndamento = new AsyncLocalStorage<string>();

export async function runInUnitOfWork<T, DB = unknown>(
  db: AnyDatabase,
  scope: ModuleScope,
  fn: (trx: Transaction<DB>) => Promise<T>,
  options: UnitOfWorkOptions = {},
): Promise<T> {
  assertScope(scope);
  const aberta = emAndamento.getStore();
  if (aberta) {
    // O PGlite tem uma conexão só: a segunda transação esperaria a primeira, que espera a segunda, para sempre.
    throw new Error(
      `A transação de ${aberta} está aberta, e o código dentro dela pediu outra, de ${scope.role}. ` +
        "Leia do outro módulo no `prepare` e avise-o no `afterCommit`: os dois rodam fora da transação.",
    );
  }
  const builder = options.readOnly ? db.transaction().setAccessMode("read only") : db.transaction();
  return builder.execute(async (trx) => {
    await sql`SELECT set_config('search_path', ${scope.searchPath}, true), set_config('role', ${scope.role}, true)`.execute(trx);
    return emAndamento.run(scope.role, () => fn(trx as unknown as Transaction<DB>));
  });
}

export function typed<DB>(trx: Kysely<unknown> | AnyDatabase): Kysely<DB> {
  return trx as unknown as Kysely<DB>;
}
