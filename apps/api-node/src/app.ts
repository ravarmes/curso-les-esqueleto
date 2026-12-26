// Monta a API: banco, login, módulos, erros e o front compilado.
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  type ApiRouter,
  createApiRouter,
  createAuthAndCsrfMiddleware,
  DatabaseAuthenticator,
  installErrorHandlers,
  isPGliteUrl,
  type ManagedDatabase,
  Mediator,
  openMigratedDatabase,
  requestIdMiddleware,
} from "@projeto/core";
import { cors } from "hono/cors";
import { logAfterCommitError } from "./after-commit-log.ts";
import { criarContasDeTeste } from "./contas-de-teste.ts";
import { criarDadosDeTeste } from "./dados-de-teste.ts";
import { registrarModulos } from "./modulos.ts";
import { registerAuthRoutes } from "./routes/auth.ts";
import { registrarFront } from "./routes/front.ts";
import { registerHealthRoutes } from "./routes/health.ts";
import { ehRotaPublica } from "./rotas-publicas.ts";

// O arquivo compilado mora em apps/api-node/dist, na mesma profundidade: o caminho até a raiz é igual.
const RAIZ = resolve(import.meta.dirname, "../../..");

export interface OpcoesDoApp {
  readonly databaseUrl?: string;
  readonly origensPermitidas?: readonly string[];
  readonly pastaDoFront?: string;
}

export interface AppDoProjeto {
  readonly app: ApiRouter;
  readonly managedDb: ManagedDatabase;
  close(): Promise<void>;
}

export async function criarApp(opcoes: OpcoesDoApp = {}): Promise<AppDoProjeto> {
  const databaseUrl = opcoes.databaseUrl ?? "pglite://memory";
  const managedDb = await openMigratedDatabase({ databaseUrl, migrationsDir: join(RAIZ, "contracts/db/migrations") });
  if (isPGliteUrl(databaseUrl)) {
    await criarContasDeTeste(managedDb.db);
    await criarDadosDeTeste(managedDb.db);
  }

  const mediator = new Mediator({ db: managedDb.db, onAfterCommitError: logAfterCommitError });
  const authenticator = new DatabaseAuthenticator(managedDb.db);
  const app = createApiRouter();
  installErrorHandlers(app);

  if (opcoes.origensPermitidas && opcoes.origensPermitidas.length > 0) {
    app.use(
      "/api/*",
      cors({
        origin: [...opcoes.origensPermitidas],
        allowMethods: ["GET", "POST", "PATCH", "PUT", "DELETE"],
        allowHeaders: ["Content-Type", "Authorization", "X-Request-Id"],
        exposeHeaders: ["X-Request-Id", "Location"],
      }),
    );
  }
  app.use("*", requestIdMiddleware());
  registerHealthRoutes(app, managedDb.db);

  const exigirLogin = createAuthAndCsrfMiddleware(authenticator);
  app.use("/api/*", (c, next) => (ehRotaPublica(c) ? next() : exigirLogin(c, next)));
  registerAuthRoutes(app, authenticator);
  registrarModulos({ app, mediator, db: managedDb.db });

  const pastaDoFront = opcoes.pastaDoFront ?? join(RAIZ, "apps/web/dist");
  if (existsSync(join(pastaDoFront, "index.html"))) registrarFront(app, pastaDoFront);

  return { app, managedDb, close: () => managedDb.close() };
}
