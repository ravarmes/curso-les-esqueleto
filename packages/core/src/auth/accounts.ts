// Criação de contas. A tela de cadastro do seu sistema é uma fatia que chama `criarConta` no preparo, antes da
// transação do módulo, e `removerConta` na compensação, se o resto falhar (docs/nucleo.md, "Contas").
import { type Role, RoleSchema } from "@projeto/contract";
import { sql } from "kysely";
import { z } from "zod";
import { writeAuditEvents } from "../audit/audit.ts";
import type { AnyDatabase } from "../db/database.ts";
import { type ModuleScope, runInUnitOfWork } from "../db/unit-of-work.ts";
import { ProblemError, parseInput } from "../http/problems.ts";
import { newUuidV7 } from "../ids.ts";
import { hashPassword } from "./password.ts";

export const AUTH_SCOPE: ModuleScope = { role: "mod_auth", searchPath: "auth" };

export const NovaContaSchema = z
  .object({
    email: z.string().trim().toLowerCase().email("e-mail inválido").max(160, "e-mail tem no máximo 160 caracteres"),
    displayName: z.string().trim().min(1, "informe o nome").max(120, "nome tem no máximo 120 caracteres"),
    role: RoleSchema,
    password: z.string().min(8, "senha tem no mínimo 8 caracteres").max(128, "senha tem no máximo 128 caracteres"),
  })
  .strict();

export interface NovaConta {
  readonly email: string;
  readonly displayName: string;
  readonly role: Role;
  readonly password: string;
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: unknown }).code === "23505";
}

/** Guarde o `userId` devolvido na tabela do seu domínio que representa a pessoa, sem chave estrangeira. */
export async function criarConta(db: AnyDatabase, novaConta: NovaConta, requestId?: string): Promise<{ userId: string }> {
  const { email, displayName, role, password } = parseInput(NovaContaSchema, novaConta);
  const passwordHash = await hashPassword(password);
  const userId = newUuidV7();
  try {
    await runInUnitOfWork(db, AUTH_SCOPE, async (trx) => {
      await sql`
        INSERT INTO auth.accounts (id, email, display_name, role, password_hash)
        VALUES (${userId}::uuid, ${email}, ${displayName}, ${role}, ${passwordHash})
      `.execute(trx);
      await writeAuditEvents(trx, [
        { action: "auth.conta-criada", resourceType: "conta", resourceId: userId, changes: { role }, ...(requestId ? { requestId } : {}) },
      ]);
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ProblemError("email-ja-cadastrado", { detail: "Já existe uma conta com este e-mail." });
    }
    throw error;
  }
  return { userId };
}

/** Desfaz uma conta criada há pouco, com as sessões dela. */
export async function removerConta(db: AnyDatabase, userId: string): Promise<void> {
  await runInUnitOfWork(db, AUTH_SCOPE, async (trx) => {
    await sql`DELETE FROM auth.accounts WHERE id = ${userId}::uuid`.execute(trx);
  });
}
