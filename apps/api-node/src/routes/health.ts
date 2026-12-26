// Sondas de vida e prontidão: a hospedagem as chama para saber se a API está no ar e com banco.
import { type AnyDatabase, type ApiRouter, ProblemError } from "@projeto/core";
import { sql } from "kysely";

export function registerHealthRoutes(app: ApiRouter, db: AnyDatabase): void {
  app.get("/health/live", (c) => c.json({ status: "live" }));

  app.get("/health/ready", async (c) => {
    try {
      await sql`SELECT 1`.execute(db);
    } catch {
      throw new ProblemError("service-unavailable", {
        detail: "Banco de dados indisponível no momento.",
        checks: { database: "down" },
      });
    }
    return c.json({ status: "ready", checks: { database: "up" } });
  });
}
