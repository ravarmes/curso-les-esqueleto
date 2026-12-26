// Contas que sobem com o banco em memória, para você entrar no sistema sem cadastrar nada. Nunca vão ao ar:
// a API só as cria em PGlite, e em produção ela se recusa a subir em PGlite (configuracao.ts).
import { PAPEIS } from "@projeto/contract";
import { type AnyDatabase, criarConta, type NovaConta } from "@projeto/core";

export const SENHA_DE_TESTE = "senha-de-teste";

/** Uma para cada papel de papeis.ts: `administrador@exemplo.br`, `usuario@exemplo.br`. */
export const CONTAS_DE_TESTE: readonly NovaConta[] = PAPEIS.map((role) => ({
  email: `${role}@exemplo.br`,
  displayName: `Conta de teste (${role})`,
  role,
  password: SENHA_DE_TESTE,
}));

export async function criarContasDeTeste(db: AnyDatabase): Promise<void> {
  for (const conta of CONTAS_DE_TESTE) {
    await criarConta(db, conta).catch((error: { code?: string }) => {
      // Num PGlite gravado em disco, as contas já existem na segunda partida.
      if (error.code !== "email-ja-cadastrado") throw error;
    });
  }
}
