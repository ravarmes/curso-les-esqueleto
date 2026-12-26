// npm test -- migrations: o SQL de contracts/db/migrations roda, em ordem, num banco vazio? A falha diz o arquivo e o erro.
import { resolve } from "node:path";
import { openMigratedDatabase } from "@projeto/core";
import { expect, test } from "vitest";

test("as migrations se aplicam num banco vazio", async () => {
  const migrationsDir = resolve(import.meta.dirname, "../../../contracts/db/migrations");
  const managed = await openMigratedDatabase({ databaseUrl: "pglite://memory", migrationsDir });
  await managed.close();
  expect(managed).toBeDefined();
});
