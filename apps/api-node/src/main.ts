// Ponto de entrada da API: `npm run dev` na sua máquina, `npm start` na hospedagem.
import { serve } from "@hono/node-server";
import { isPGliteUrl } from "@projeto/core";
import { criarApp } from "./app.ts";
import { explicarFalha } from "./conexao.ts";
import { lerConfiguracao } from "./configuracao.ts";
import { CONTAS_DE_TESTE, SENHA_DE_TESTE } from "./contas-de-teste.ts";

try {
  // O `npm run build` troca esta expressão por `true`: o arquivo compilado é sempre de produção.
  const config = lerConfiguracao(process.env, process.env.NODE_ENV === "production");
  const { app, close } = await criarApp(config);

  const server = serve({ fetch: app.fetch, port: config.porta, hostname: config.endereco }, ({ port }) => {
    console.log(`API no ar em http://${config.endereco}:${port}`);
    if (isPGliteUrl(config.databaseUrl)) {
      const contas = CONTAS_DE_TESTE.map((c) => `${c.email} (${c.role})`).join(", ");
      console.log(`Banco em memória. Contas de teste: ${contas}, senha ${SENHA_DE_TESTE}`);
    }
  });
  server.on("error", (error: NodeJS.ErrnoException) => {
    console.error(
      error.code === "EADDRINUSE"
        ? `A porta ${config.porta} já está em uso: feche o outro programa ou defina a variável PORT.`
        : `A API não conseguiu escutar: ${error.message}`,
    );
    process.exit(1);
  });

  const encerrar = (): void => {
    server.close(() => void close().finally(() => process.exit(0)));
  };
  process.on("SIGINT", encerrar);
  process.on("SIGTERM", encerrar);
} catch (error) {
  console.error(`A API não subiu. ${explicarFalha(error)}`);
  process.exit(1);
}
