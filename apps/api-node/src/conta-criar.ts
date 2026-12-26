// npm run conta:criar: cria uma conta no banco de DATABASE_URL, da sua máquina (atividade 12).
// Pergunta os dados, ou lê --email, --nome e --papel e a variável SENHA, para rodar sem perguntas.
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { parseArgs } from "node:util";
import { PAPEIS, type Role } from "@projeto/contract";
import { criarConta, isPGliteUrl, openMigratedDatabase, ProblemError } from "@projeto/core";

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
  const { values } = parseArgs({
    args: [...args],
    options: { email: { type: "string" }, nome: { type: "string" }, papel: { type: "string" } },
  });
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
        "Na sua máquina não é preciso criar conta: `npm run dev` já traz duas de teste.",
    );
  }
  return databaseUrl;
}

async function principal(): Promise<void> {
  // Só este comando lê o .env: assim, `npm run dev` nunca toca no banco que está no ar.
  const arquivo = join(RAIZ, ".env");
  if (existsSync(arquivo)) process.loadEnvFile(arquivo);
  const databaseUrl = lerBanco(process.env);
  const dados = await lerDados(process.argv.slice(2), process.env, criarPerguntas());

  const managed = await openMigratedDatabase({ databaseUrl, migrationsDir: join(RAIZ, "contracts/db/migrations") });
  try {
    await criarConta(managed.db, dados);
    console.log(`Conta criada: ${dados.email.trim().toLowerCase()} (${dados.role}).`);
  } finally {
    await managed.close();
  }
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
  return (error as Error).message;
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  try {
    await principal();
    process.exit(0);
  } catch (error) {
    console.error(`\nA conta não foi criada. ${explicar(error)}`);
    process.exit(1);
  }
}
