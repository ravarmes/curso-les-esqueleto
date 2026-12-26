// Conexão com o PostgreSQL: `pg` em produção e PGlite, em memória, no desenvolvimento e nos testes.
import type { PGlite } from "@electric-sql/pglite";
import { Kysely, PostgresDialect } from "kysely";
import pg from "pg";
import { createRawPGlite, PGliteDialect } from "./pglite-dialect.ts";

export type AnyDatabase = Kysely<Record<string, never>>;

export interface DatabaseConfig {
  /** `pglite://memory`, `pglite://./scratch/banco` ou `postgresql://...` */
  readonly databaseUrl: string;
  /**
   * Com que identidade a conexão trabalha. `app` não tem permissão nenhuma: só a unidade de trabalho, que veste a
   * role de um módulo, consegue ler e gravar. `owner` é o dono das tabelas e serve só para aplicar as migrations.
   */
  readonly identity: "app" | "owner";
}

export interface ManagedDatabase {
  readonly db: AnyDatabase;
  readonly pglite?: PGlite;
  readonly rawExec: (sqlText: string) => Promise<void>;
  readonly close: () => Promise<void>;
}

const BECOME_APP = "SET ROLE app";

export function isPGliteUrl(databaseUrl: string): boolean {
  return databaseUrl.startsWith("pglite://");
}

type ConnectCallback = (error: Error | null, client?: pg.Client) => void;

/** Cliente do `pg` que assume a role `app` ao conectar. Se não conseguir, a conexão falha em vez de seguir como dono. */
class AppClient extends pg.Client {
  override connect(): Promise<pg.Client>;
  override connect(callback: ConnectCallback): void;
  override connect(callback?: ConnectCallback): Promise<pg.Client> | void {
    const ready = this.#connectAsApp();
    if (!callback) return ready;
    ready.then(
      () => callback(null, this),
      (error: Error) => callback(error),
    );
  }

  async #connectAsApp(): Promise<pg.Client> {
    await super.connect();
    try {
      await this.query(BECOME_APP);
    } catch (error) {
      await this.end();
      throw error;
    }
    return this;
  }
}

export async function createManagedDatabase(config: DatabaseConfig): Promise<ManagedDatabase> {
  return isPGliteUrl(config.databaseUrl) ? openPGlite(config) : openPostgres(config);
}

async function openPGlite({ databaseUrl, identity }: DatabaseConfig): Promise<ManagedDatabase> {
  const client = createRawPGlite(databaseUrl.slice("pglite://".length) || "memory");
  const managed: ManagedDatabase = {
    db: new Kysely<Record<string, never>>({ dialect: new PGliteDialect(client) }),
    pglite: client,
    rawExec: async (sqlText) => {
      await client.exec(sqlText);
    },
    close: async () => {
      await managed.db.destroy();
    },
  };
  if (identity === "app") await becomeApp(managed);
  return managed;
}

/** O PGlite tem uma conexão só: a mesma que aplicou as migrations como dono passa a trabalhar como `app`. */
export async function becomeApp(managed: ManagedDatabase): Promise<void> {
  await managed.rawExec(BECOME_APP);
}

function openPostgres({ databaseUrl, identity }: DatabaseConfig): ManagedDatabase {
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    // As migrations usam uma trava da sessão: com uma conexão só, quem trava é quem destrava.
    max: identity === "owner" ? 1 : 10,
    ...(identity === "app" ? { Client: AppClient } : {}),
  });
  // O banco gratuito adormece e derruba as conexões ociosas. Sem este ouvinte, o Node encerraria a API.
  pool.on("error", (error) => {
    console.error(JSON.stringify({ level: "warn", message: "Conexão ociosa encerrada pelo banco", error: error.message }));
  });
  // Em uso, a conexão que cai avisa duas vezes: a consulta falha, e quem a pediu recebe o erro, e o cliente emite
  // `error`. Sem alguém ouvindo este segundo aviso, o Node também encerraria a API, com todos os pedidos dela.
  pool.on("connect", (client) => client.on("error", () => undefined));
  const db = new Kysely<Record<string, never>>({ dialect: new PostgresDialect({ pool }) });
  return {
    db,
    rawExec: async (sqlText) => {
      await pool.query(sqlText);
    },
    close: async () => {
      await db.destroy();
    },
  };
}
