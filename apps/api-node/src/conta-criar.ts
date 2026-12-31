// npm run conta:criar: cria uma conta no banco de DATABASE_URL, da sua máquina (atividade 15).
// Pergunta os dados, ou lê --email, --nome e --papel e a variável SENHA, para rodar sem perguntas.
import { existsSync, realpathSync } from "node:fs";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { parseArgs } from "node:util";
import { PAPEIS, type Role } from "@projeto/contract";
import { createManagedDatabase, criarConta, isPGliteUrl, ProblemError } from "@projeto/core";
import { conferirConexao, explicarFalha } from "./conexao.ts";

const RAIZ = resolve(import.meta.dirname, "../../..");

export interface DadosDaConta {
  readonly email: string;
  readonly displayName: string;
  readonly role: Role;
  readonly password: string;
}

/** `perguntar` só é chamada para o que não veio nas opções; `oculta` esconde o que se digita. */
export async function lerDados(
  args: readonly string[],
  env: Readonly<Record<string, string | undefined>>,
  perguntar: (pergunta: string, oculta?: boolean) => Promise<string>,
): Promise<DadosDaConta> {
  const { values, positionals } = parseArgs({
    args: [...args],
    allowPositionals: true,
    options: { email: { type: "string" }, nome: { type: "string" }, papel: { type: "string" } },
  });
  if (positionals.length > 0) {
    throw new Error("Rode só `npm run conta:criar`, sem nada depois, e responda às perguntas. No PowerShell, o npm perde o nome das opções.");
  }
  const email = values.email ?? (await perguntar("E-mail: "));
  const displayName = values.nome ?? (await perguntar("Nome: "));
  const papel = (values.papel ?? (await perguntar(`Papel (${PAPEIS.join(" ou ")}): `))).trim();
  if (!(PAPEIS as readonly string[]).includes(papel)) {
    throw new Error(`O papel "${papel}" não existe. Os papéis estão em packages/contract/src/papeis.ts: ${PAPEIS.join(", ")}.`);
  }
  let password = env["SENHA"];
  if (!password) {
    password = await perguntar("Senha (8 caracteres ou mais): ", true);
    if (password !== (await perguntar("Repita a senha: ", true))) throw new Error("As duas senhas são diferentes.");
  }
  return { email, displayName, role: papel as Role, password };
}

export function lerBanco(env: Readonly<Record<string, string | undefined>>): string {
  const databaseUrl = env["DATABASE_URL"]?.trim();
  if (!databaseUrl || isPGliteUrl(databaseUrl)) {
    throw new Error(
      "DATABASE_URL não está configurada. Copie .env.exemplo para .env e ponha nele a conexão do banco que está no ar. " +
        "Na sua máquina não é preciso criar conta: `npm run dev` já traz uma para cada papel.",
    );
  }
  return conferirConexao(databaseUrl);
}

/**
 * Só conecta, sem aplicar migrations: as que estão na sua máquina podem não ter ido ao ar, e a versão que está lá pararia de
 * subir ao encontrar no banco uma migration que ela não conhece.
 */
export async function criarNoBanco(databaseUrl: string, dados: DadosDaConta): Promise<void> {
  try {
    const managed = await createManagedDatabase({ databaseUrl, identity: "app" });
    try {
      await criarConta(managed.db, dados);
    } finally {
      await managed.close();
    }
  } catch (error) {
    // Falta a role `app` (22023), o schema (3F000) ou a tabela (42P01): é a API que os cria, na primeira partida.
    if (["22023", "3F000", "42P01"].includes((error as { code?: string }).code ?? "")) {
      throw new Error("O banco ainda não tem as tabelas do sistema. Implante a API primeiro: ela as cria ao subir (atividade 15).");
    }
    throw error;
  }
}

async function principal(): Promise<void> {
  // Só este comando lê o .env: assim, `npm run dev` nunca toca no banco que está no ar.
  const arquivo = join(RAIZ, ".env");
  if (existsSync(arquivo)) process.loadEnvFile(arquivo);
  const databaseUrl = lerBanco(process.env);
  const dados = await lerDados(process.argv.slice(2), process.env, criarPerguntas());

  await criarNoBanco(databaseUrl, dados);
  console.log(`Conta criada: ${dados.email.trim().toLowerCase()} (${dados.role}).`);
}

function criarPerguntas() {
  let muda = false;
  const saida = new Writable({
    write(pedaco, _codificacao, pronto) {
      if (!muda) process.stdout.write(pedaco);
      pronto();
    },
  });
  const linhas = createInterface({ input: process.stdin, output: saida, terminal: process.stdin.isTTY === true });
  // As linhas ficam na fila: com a entrada vinda de um arquivo, elas chegam antes das perguntas.
  const fila = linhas[Symbol.asyncIterator]();
  return async (pergunta: string, oculta = false): Promise<string> => {
    process.stdout.write(pergunta);
    muda = oculta;
    const { value, done } = await fila.next();
    muda = false;
    if (oculta) process.stdout.write("\n");
    if (done) throw new Error("A entrada terminou antes da resposta. Nada foi criado.");
    return String(value);
  };
}

function explicar(error: unknown): string {
  if (error instanceof ProblemError) {
    const campos = (error.errors ?? []).map((e) => `  ${e.field}: ${e.message}`);
    return [error.detail ?? error.message, ...campos].join("\n");
  }
  return explicarFalha(error);
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(import.meta.filename)) {
  try {
    await principal();
    process.exit(0);
  } catch (error) {
    console.error(`\nA conta não foi criada. ${explicar(error)}`);
    process.exit(1);
  }
}
