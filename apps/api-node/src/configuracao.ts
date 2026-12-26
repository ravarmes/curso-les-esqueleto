// O que a API lê do ambiente. A hospedagem define PORT; o resto você configura no painel dela (atividade 12).
import { isPGliteUrl } from "@projeto/core";

export interface Configuracao {
  readonly producao: boolean;
  readonly databaseUrl: string;
  readonly porta: number;
  readonly endereco: string;
  /** Origens aceitas quando o front mora em outro endereço, como `https://meu-front.github.io`. */
  readonly origensPermitidas: readonly string[];
}

export function lerConfiguracao(env: Readonly<Record<string, string | undefined>>, producao: boolean): Configuracao {
  const databaseUrl = env["DATABASE_URL"]?.trim() || "pglite://memory";
  if (producao && isPGliteUrl(databaseUrl)) {
    throw new Error(
      "DATABASE_URL não está configurada. No ar, a API precisa de um PostgreSQL de verdade: o banco em memória some " +
        "quando o processo para, e as contas de teste têm senha conhecida. Crie o banco e configure a variável no painel " +
        "da hospedagem (atividade 12). Para rodar na sua máquina, use `npm run dev`.",
    );
  }
  const porta = Number(env["PORT"] ?? "3000");
  if (!Number.isInteger(porta) || porta < 0 || porta > 65_535) {
    throw new Error(`PORT precisa ser um número de porta, e veio '${env["PORT"]}'.`);
  }
  return {
    producao,
    databaseUrl,
    porta,
    endereco: env["HOST"] ?? (producao ? "0.0.0.0" : "127.0.0.1"),
    origensPermitidas: (env["ORIGENS_PERMITIDAS"] ?? "")
      .split(",")
      .map((origem) => origem.trim().replace(/\/$/, ""))
      .filter((origem) => origem !== ""),
  };
}
