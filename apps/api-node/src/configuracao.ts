// O que a API lê do ambiente. A hospedagem define PORT; o resto você configura no painel dela (atividade 15).
import { isPGliteUrl } from "@projeto/core";
import { conferirConexao } from "./conexao.ts";

export interface Configuracao {
  readonly producao: boolean;
  readonly databaseUrl: string;
  readonly porta: number;
  readonly endereco: string;
  /** Origens aceitas quando o front mora em outro endereço, como `https://meu-front.github.io`. */
  readonly origensPermitidas: readonly string[];
}

/** O navegador manda só `https://ana.github.io`, mesmo que o front more em `https://ana.github.io/loja/`. */
function lerOrigem(endereco: string): string {
  const url = URL.canParse(endereco) ? new URL(endereco) : null;
  if (url?.protocol !== "https:" && url?.protocol !== "http:") {
    throw new Error(`ORIGENS_PERMITIDAS traz endereços completos, separados por vírgula, como https://meu-front.github.io, e veio '${endereco}'.`);
  }
  return url.origin;
}

export function lerConfiguracao(env: Readonly<Record<string, string | undefined>>, producao: boolean): Configuracao {
  const databaseUrl = env["DATABASE_URL"]?.trim() || "pglite://memory";
  if (producao && isPGliteUrl(databaseUrl)) {
    throw new Error(
      "DATABASE_URL não está configurada. No ar, a API precisa de um PostgreSQL de verdade: o banco em memória some " +
        "quando o processo para, e as contas de teste têm senha conhecida. Crie o banco e configure a variável no painel " +
        "da hospedagem (atividade 15). Para rodar na sua máquina, use `npm run dev`. O `.env` não é lido aqui, de propósito: " +
        "nele fica a conexão do banco que está no ar, e só o `npm run conta:criar` a usa. Para testar com outro PostgreSQL, " +
        "defina DATABASE_URL no terminal antes do `npm start`.",
    );
  }
  const porta = Number(env["PORT"] ?? "3000");
  if (!Number.isInteger(porta) || porta < 0 || porta > 65_535) {
    throw new Error(`PORT precisa ser um número de porta, e veio '${env["PORT"]}'.`);
  }
  return {
    producao,
    databaseUrl: isPGliteUrl(databaseUrl) ? databaseUrl : conferirConexao(databaseUrl),
    porta,
    endereco: env["HOST"] ?? (producao ? "0.0.0.0" : "127.0.0.1"),
    origensPermitidas: (env["ORIGENS_PERMITIDAS"] ?? "")
      .split(",")
      .map((endereco) => endereco.trim())
      .filter((endereco) => endereco !== "")
      .map(lerOrigem),
  };
}
