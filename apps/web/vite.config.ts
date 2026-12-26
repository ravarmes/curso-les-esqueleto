import { env } from "node:process";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// `npm run dev:web` repassa /api para a API de `npm run dev`: o navegador vê um endereço só, como no ar.
const api = env.API_LOCAL ?? "http://127.0.0.1:3000";

// No Codespaces, o navegador chega pelo domínio de encaminhamento de portas, que o Vite recusa por padrão.
const codespaces = env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN;

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { "/api": api, "/health": api },
    ...(codespaces ? { host: true, allowedHosts: [`.${codespaces}`] } : {}),
  },
});
