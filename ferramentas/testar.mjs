// npm test e npm run test:watch: o Vitest, chamado pelo caminho da pasta como ele está no disco.
// No Windows, um terminal aberto em `c:\`, com a letra minúscula, faria o Vitest carregar duas cópias de si mesmo, e nenhum teste rodaria.
import { comando, programa, rodar } from "./lib/projeto.mjs";

await comando(async () => (await rodar([programa("vitest"), ...process.argv.slice(2)], { mostrar: true })).codigo);
