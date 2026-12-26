// Login com senha e sessão guardada no banco: cookie HttpOnly com CSRF no navegador, Bearer fora dele.
import { randomBytes } from "node:crypto";
import type { Principal, Role } from "@projeto/contract";
import { sql } from "kysely";
import { writeAuditEvents } from "../audit/audit.ts";
import type { AnyDatabase } from "../db/database.ts";
import { runInUnitOfWork } from "../db/unit-of-work.ts";
import { ProblemError } from "../http/problems.ts";
import { AUTH_SCOPE } from "./accounts.ts";
import { hashPassword, verifyPassword } from "./password.ts";

export const SESSION_COOKIE_NAME = "sessao";
export const CSRF_COOKIE_NAME = "csrf";
export const SESSION_TTL_HOURS = 12;

export interface SessionCreationResult {
  readonly sessionId: string;
  readonly csrfToken: string;
  readonly principal: Principal;
}

interface AccountRow {
  readonly id: string;
  readonly email: string;
  readonly display_name: string;
  readonly role: Role;
  readonly password_hash: string;
  readonly active: boolean;
}

const newToken = (): string => randomBytes(24).toString("base64url");

const toPrincipal = (row: Pick<AccountRow, "id" | "email" | "display_name" | "role">): Principal => ({
  userId: row.id,
  role: row.role,
  displayName: row.display_name,
  email: row.email,
});

export class DatabaseAuthenticator {
  readonly #db: AnyDatabase;
  /** Conferida quando a conta não existe, para a resposta demorar o mesmo e não revelar quem tem cadastro. */
  readonly #decoyHash = hashPassword(newToken());

  constructor(db: AnyDatabase) {
    this.#db = db;
  }

  async login(emailInput: string, password: string, requestId?: string): Promise<SessionCreationResult> {
    const account = await this.#findAccount(emailInput.trim().toLowerCase());
    const passwordOk = await verifyPassword(password, account?.password_hash ?? (await this.#decoyHash));
    const accepted = account !== undefined && account.active && passwordOk;
    const session = { sessionId: newToken(), csrfToken: newToken() };

    // A recusa também é gravada, e a transação termina antes do erro: lançado lá dentro, ele desfaria o registro.
    await runInUnitOfWork(this.#db, AUTH_SCOPE, async (trx) => {
      if (accepted) {
        const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 3600_000).toISOString();
        await sql`DELETE FROM auth.sessions WHERE user_id = ${account.id}::uuid AND expires_at <= now()`.execute(trx);
        await sql`
          INSERT INTO auth.sessions (id, user_id, csrf_token, expires_at)
          VALUES (${session.sessionId}, ${account.id}::uuid, ${session.csrfToken}, ${expiresAt}::timestamptz)
        `.execute(trx);
      }
      await writeAuditEvents(trx, [
        {
          action: "auth.login",
          resourceType: "session",
          resourceId: account?.id ?? null,
          actorId: account?.id ?? null,
          actorRole: account?.role ?? null,
          result: accepted ? "sucesso" : "negado",
          reason: accepted ? null : !account ? "conta-inexistente" : !account.active ? "conta-inativa" : "senha-incorreta",
          ...(requestId ? { requestId } : {}),
        },
      ]);
    });

    if (!accepted) {
      throw new ProblemError("unauthenticated", { detail: "E-mail ou senha incorretos." });
    }
    return { ...session, principal: toPrincipal(account) };
  }

  async resolveSession(sessionId: string): Promise<{ principal: Principal; csrfToken: string } | null> {
    if (!sessionId) return null;
    return runInUnitOfWork(
      this.#db,
      AUTH_SCOPE,
      async (trx) => {
        const res = await sql<AccountRow & { csrf_token: string }>`
          SELECT a.id, a.email, a.display_name, a.role, s.csrf_token
          FROM auth.sessions s
          JOIN auth.accounts a ON a.id = s.user_id
          WHERE s.id = ${sessionId} AND s.expires_at > now() AND a.active
        `.execute(trx);
        const row = res.rows[0];
        return row ? { principal: toPrincipal(row), csrfToken: row.csrf_token } : null;
      },
      { readOnly: true },
    );
  }

  async logout(sessionId: string, principal: Principal, requestId?: string): Promise<void> {
    await runInUnitOfWork(this.#db, AUTH_SCOPE, async (trx) => {
      await sql`DELETE FROM auth.sessions WHERE id = ${sessionId}`.execute(trx);
      await writeAuditEvents(trx, [
        {
          action: "auth.logout",
          resourceType: "session",
          resourceId: principal.userId,
          actorId: principal.userId,
          actorRole: principal.role,
          ...(requestId ? { requestId } : {}),
        },
      ]);
    });
  }

  #findAccount(email: string): Promise<AccountRow | undefined> {
    return runInUnitOfWork(
      this.#db,
      AUTH_SCOPE,
      async (trx) => {
        const res = await sql<AccountRow>`
          SELECT id, email, display_name, role, password_hash, active FROM auth.accounts WHERE email = ${email}
        `.execute(trx);
        return res.rows[0];
      },
      { readOnly: true },
    );
  }
}
