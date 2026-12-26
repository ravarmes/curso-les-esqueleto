// O front compilado (`npm run build`) sai do mesmo endereço da API: sem CORS e com o cookie de sessão valendo.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { serveStatic } from "@hono/node-server/serve-static";
import type { ApiRouter } from "@projeto/core";

const EH_DA_API = /^\/(api|health)(\/|$)/;

export function registrarFront(app: ApiRouter, pasta: string): void {
  const arquivos = serveStatic({ root: pasta });
  const pagina = readFileSync(join(pasta, "index.html"), "utf8");

  app.get("*", async (c, next) => {
    if (EH_DA_API.test(c.req.path)) return next();
    const arquivo = await arquivos(c, async () => undefined);
    if (arquivo) return arquivo;
    // Endereço de tela, como /pedidos/42: quem resolve é o front. Um arquivo que falta continua sendo 404.
    if (/\.[a-z0-9]+$/i.test(c.req.path)) return next();
    return c.html(pagina);
  });
}
