// O repositório de verdade, no schema `acervo`, com a role `mod_acervo` que a transação já vestiu.
import { ProblemError, typed } from "@projeto/core";
import type { ColumnType, Kysely, Selectable } from "kysely";
import { Isbn, type ObraProps, TituloDaObra } from "../dominio/obra.ts";
import type { ObraRepository } from "../dominio/obra-repository.ts";

interface TabelaDeObras {
  id: string;
  titulo: string;
  /** `jsonb`: grava como texto JSON e volta como lista. */
  autores: ColumnType<string[], string>;
  assunto: string;
  isbn: string | null;
  /** Volta como `Date`. Para filtrar por data, compare com um `Date` também: `.where("criado_em", ">=", new Date(inicio))`. */
  criado_em: ColumnType<Date, string>;
}

interface BancoDoAcervo {
  "acervo.obras": TabelaDeObras;
}

/** O nome que o PostgreSQL dá ao `UNIQUE` da coluna. Uma tabela com duas restrições dá dois erros diferentes. */
const ISBN_UNICO = "obras_isbn_key";

export class KyselyObraRepository implements ObraRepository {
  readonly #db: Kysely<BancoDoAcervo>;

  constructor(trx: Kysely<unknown>) {
    this.#db = typed<BancoDoAcervo>(trx);
  }

  async inserir(obra: ObraProps): Promise<void> {
    try {
      await this.#db
        .insertInto("acervo.obras")
        .values({
          id: obra.id,
          titulo: obra.titulo.valor,
          autores: JSON.stringify(obra.autores),
          assunto: obra.assunto,
          isbn: obra.isbn?.valor ?? null,
          criado_em: obra.criadoEm,
        })
        .execute();
    } catch (error) {
      if ((error as { constraint?: string }).constraint === ISBN_UNICO) {
        throw new ProblemError("isbn-ja-cadastrado", { detail: `Já existe uma obra com o ISBN ${obra.isbn?.valor}.` });
      }
      throw error;
    }
  }

  async buscarPorId(obraId: string): Promise<ObraProps | null> {
    const linha = await this.#db.selectFrom("acervo.obras").selectAll().where("id", "=", obraId).executeTakeFirst();
    return linha ? paraObra(linha) : null;
  }
}

function paraObra(linha: Selectable<TabelaDeObras>): ObraProps {
  return {
    id: linha.id,
    titulo: TituloDaObra.de(linha.titulo),
    autores: linha.autores,
    assunto: linha.assunto,
    isbn: linha.isbn === null ? null : Isbn.de(linha.isbn),
    criadoEm: linha.criado_em.toISOString(),
  };
}
