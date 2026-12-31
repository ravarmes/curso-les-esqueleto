// A conexão do banco que está no ar: o que se confere antes de usá-la e o que dizer quando ela falha. Quem usa: a partida da API e o
// `npm run conta:criar`. Nenhuma mensagem mostra a conexão, porque ela traz a senha.

export function conferirConexao(databaseUrl: string): string {
  if (!/^postgres(ql)?:\/\/\S+$/.test(databaseUrl)) {
    throw new Error("DATABASE_URL não é uma conexão do PostgreSQL. Copie do painel do banco só o endereço, que começa com postgresql://, sem aspas e sem a palavra psql.");
  }
  if (!URL.canParse(databaseUrl)) {
    throw new Error("DATABASE_URL não se lê como um endereço. Copie a conexão de novo. Se a senha tem #, / ou ?, escreva %23, %2F ou %3F no lugar.");
  }
  if (new URL(databaseUrl).hostname.includes("-pooler")) {
    throw new Error(
      'DATABASE_URL traz a conexão agrupada, com "-pooler" no endereço, e as migrations não funcionam nela. No Neon, em Connect, desligue ' +
        "Connection pooling e copie de novo.",
    );
  }
  return databaseUrl;
}

const SEM_RESPOSTA = ["ENOTFOUND", "EAI_AGAIN", "ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "EHOSTUNREACH", "ENETUNREACH"];

/** A mensagem de um erro, com o que fazer quando ele é da conexão. */
export function explicarFalha(error: unknown): string {
  const { code = "", message } = error as Error & { code?: string };
  if (SEM_RESPOSTA.includes(code)) return "O banco não respondeu no endereço que está em DATABASE_URL. Confira se você copiou a conexão inteira.";
  if (code === "28P01") return "O banco recusou o usuário ou a senha que estão em DATABASE_URL. A senha mudou? Copie a conexão de novo.";
  // O mesmo código serve ao usuário que não existe e à conexão sem criptografia
  if (code === "28000") return "O banco recusou a entrada. Confira em DATABASE_URL o usuário e, no fim, ?sslmode=require, que o banco na nuvem exige.";
  if (code === "3D000") return "Não existe, nesse servidor, o banco que está no fim de DATABASE_URL. Copie a conexão de novo.";
  return message;
}
