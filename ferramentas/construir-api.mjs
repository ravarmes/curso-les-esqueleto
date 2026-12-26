// A segunda parte do npm run build: junta a API num arquivo só, apps/api-node/dist/main.mjs, que o npm start roda.
import { join } from "node:path";
import { build } from "esbuild";
import { RAIZ } from "./lib/projeto.mjs";

const api = join(RAIZ, "apps/api-node");

await build({
  entryPoints: [join(api, "src/main.ts")],
  outfile: join(api, "dist/main.mjs"),
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  sourcemap: true,
  // Bibliotecas que carregam arquivos próprios ficam fora do pacote e vêm de node_modules.
  external: ["pg", "@electric-sql/pglite", "@electric-sql/pglite/*"],
  // O arquivo compilado é sempre de produção: sem banco configurado, ele não sobe (apps/api-node/src/configuracao.ts).
  define: { "process.env.NODE_ENV": '"production"' },
  logLevel: "warning",
});
console.log("API compilada em apps/api-node/dist/main.mjs");
