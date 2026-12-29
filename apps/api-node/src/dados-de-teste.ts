// Registros que sobem com o banco em memória, depois das contas. O banco da sua máquina nasce vazio a cada partida: ponha
// aqui o cadastro de que as suas telas precisam, como os laboratórios de quem vai reservar um. Nada disto vai ao ar.
// Nos ids, use a forma 0193b2c0-0000-7000-8000-000000000101 e mude o fim: o contrato recusa uma como 11111111-1111-1111-1111-111111111111.
import { type AnyDatabase, runInUnitOfWork } from "@projeto/core";
import { sql } from "kysely";

export async function criarDadosDeTeste(db: AnyDatabase): Promise<void> {
  // Uma unidade de trabalho por módulo, com a role e o schema dele. O ON CONFLICT serve ao banco gravado em disco.
  // [exemplo:inicio]
  await runInUnitOfWork(db, { role: "mod_acervo", searchPath: "acervo" }, (trx) =>
    sql`
      INSERT INTO acervo.obras (id, titulo, autores, assunto)
      VALUES ('0193b2c0-0000-7000-8000-000000000101', 'Clean Code', '["Robert C. Martin"]', 'Programação')
      ON CONFLICT (id) DO NOTHING
    `.execute(trx),
  );
  // [exemplo:fim]
}
