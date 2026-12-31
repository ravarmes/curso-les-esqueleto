// Um projeto só: tudo roda em Node, sem navegador e sem banco instalado (o PGlite sobe em memória).
// O teste de uma tela pede um navegador simulado na primeira linha dele: `// @vitest-environment jsdom`.
import { defineConfig } from "vitest/config";

export default defineConfig({
  // O teste de uma tela (.test.tsx) lê o JSX como o front o compila, sem importar o React em cada arquivo.
  esbuild: { jsx: "automatic" },
  test: {
    environment: "node",
    include: ["packages/**/*.test.{ts,tsx}", "apps/**/*.test.{ts,tsx}", "ferramentas/**/*.test.mjs"],
    exclude: ["**/node_modules/**", "**/dist/**", "scratch/**"],
    testTimeout: 30_000,
    hookTimeout: 60_000,
    // Cada arquivo de banco sobe um PostgreSQL em memória: poucos por vez, para não faltar memória no notebook.
    maxWorkers: 4,
  },
});
