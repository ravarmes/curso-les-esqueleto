// Aplica as migrations de contracts/db/migrations, em ordem e uma vez só (ADR-0018 da biblioteca).
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { sql } from "kysely";
import { becomeApp, createManagedDatabase, isPGliteUrl, type ManagedDatabase } from "../database.ts";

export interface MigrationFile {
  readonly version: string;
  readonly name: string;
  readonly fileName: string;
  readonly content: string;
  readonly checksum: string;
}

interface AppliedMigration {
  readonly version: string;
  readonly name: string;
  readonly checksum: string;
}

const ADVISORY_LOCK_KEY = 20261226;
const MIGRATION_FILE_RE = /^(\d{4})_([a-z0-9_]+)\.sql$/;

/** O mesmo arquivo salvo com CRLF, no Windows, e com LF, no Linux, tem o mesmo checksum. */
function withLineFeeds(text: string): string {
  return text.replace(/\r\n/g, "\n");
}

export function loadMigrations(migrationsDir: string): MigrationFile[] {
  const files: MigrationFile[] = [];
  for (const fileName of readdirSync(migrationsDir).sort()) {
    if (!fileName.endsWith(".sql")) continue;
    const match = MIGRATION_FILE_RE.exec(fileName);
    if (!match) {
      throw new Error(`nome de migration inválido: '${fileName}' (esperado NNNN_descricao.sql)`);
    }
    const version = match[1]!;
    if (files.some((f) => f.version === version)) {
      throw new Error(`há duas migrations com o número ${version}`);
    }
    const content = withLineFeeds(readFileSync(join(migrationsDir, fileName), "utf8"));
    files.push({ version, name: match[2]!, fileName, content, checksum: createHash("sha256").update(content).digest("hex") });
  }
  return files;
}

/** Confere o que já está no banco contra o disco e devolve o que falta aplicar. */
export function pendingMigrations(files: readonly MigrationFile[], applied: readonly AppliedMigration[]): MigrationFile[] {
  const errors: string[] = [];
  const onDisk = new Map(files.map((f) => [f.version, f]));
  const last = applied.reduce((max, a) => (a.version > max ? a.version : max), "");

  for (const { version, name, checksum } of applied) {
    const file = onDisk.get(version);
    if (!file) {
      errors.push(`a migration ${version} (${name}) está aplicada no banco, mas o arquivo sumiu`);
    } else if (file.checksum !== checksum) {
      errors.push(`a migration ${file.fileName} mudou depois de aplicada (checksum diferente): desfaça a mudança e crie outra`);
    }
  }

  const pending = files.filter((f) => !applied.some((a) => a.version === f.version));
  for (const file of pending) {
    if (file.version <= last) {
      errors.push(`a migration ${file.fileName} está fora de ordem: a ${last} já foi aplicada`);
    }
  }
  if (errors.length > 0) throw new Error(errors.join("; "));
  return pending;
}

/** Precisa de uma conexão de dono (`identity: "owner"`). Devolve as versões que aplicou agora. */
export async function migrateDatabase(managed: ManagedDatabase, migrationsDir: string): Promise<string[]> {
  const files = loadMigrations(migrationsDir);
  const done: string[] = [];

  await sql`SELECT pg_advisory_lock(${ADVISORY_LOCK_KEY})`.execute(managed.db);
  try {
    await managed.rawExec(`
      CREATE SCHEMA IF NOT EXISTS meta;
      CREATE TABLE IF NOT EXISTS meta.schema_migrations (
        version    text        PRIMARY KEY,
        name       text        NOT NULL,
        checksum   text        NOT NULL,
        applied_at timestamptz NOT NULL DEFAULT now()
      );
    `);
    const applied = await sql<AppliedMigration>`
      SELECT version, name, checksum FROM meta.schema_migrations ORDER BY version
    `.execute(managed.db);

    for (const file of pendingMigrations(files, applied.rows)) {
      try {
        await managed.db.transaction().execute(async (trx) => {
          await sql`SELECT set_config('lock_timeout', '5s', true)`.execute(trx);
          // O arquivo tem vários comandos. O PGlite os aceita só pelo `exec`, que usa a mesma conexão da transação.
          if (managed.pglite) {
            await managed.pglite.exec(file.content);
          } else {
            await sql.raw(file.content).execute(trx);
          }
          await sql`
            INSERT INTO meta.schema_migrations (version, name, checksum)
            VALUES (${file.version}, ${file.name}, ${file.checksum})
          `.execute(trx);
        });
      } catch (error) {
        throw new Error(`a migration ${file.fileName} falhou e foi desfeita: ${(error as Error).message}`, { cause: error });
      }
      done.push(file.version);
    }
  } finally {
    await sql`SELECT pg_advisory_unlock(${ADVISORY_LOCK_KEY})`.execute(managed.db).catch(() => undefined);
  }
  return done;
}

/** Aplica o que falta, como dono, e devolve a conexão da aplicação, que trabalha como `app`. */
export async function openMigratedDatabase(options: {
  readonly databaseUrl: string;
  readonly migrationsDir: string;
}): Promise<ManagedDatabase> {
  const owner = await createManagedDatabase({ databaseUrl: options.databaseUrl, identity: "owner" });
  try {
    await migrateDatabase(owner, options.migrationsDir);
    if (isPGliteUrl(options.databaseUrl)) {
      await becomeApp(owner);
      return owner;
    }
  } catch (error) {
    await owner.close();
    throw error;
  }
  await owner.close();
  return createManagedDatabase({ databaseUrl: options.databaseUrl, identity: "app" });
}
