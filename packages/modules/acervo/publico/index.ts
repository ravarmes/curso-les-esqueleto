// A fachada do Acervo: a única porta por onde outro módulo entra. Ela devolve um resumo, e não o agregado.
import { type AnyDatabase, runInUnitOfWork } from "@projeto/core";
import { ACERVO_SCOPE } from "../fatias/compartilhado.ts";
import { KyselyObraRepository } from "../infraestrutura/kysely-obra-repository.ts";

export interface ResumoDaObra {
  readonly id: string;
  readonly titulo: string;
}

export interface AcervoFacade {
  buscarObra(obraId: string): Promise<ResumoDaObra | null>;
}

/** Quem pergunta chama isto no preparo do caso de uso, antes da própria transação (Capítulo 3, Seção 3.6). */
export function criarAcervoFacadeEmProcesso(db: AnyDatabase): AcervoFacade {
  return {
    buscarObra: (obraId) =>
      runInUnitOfWork(
        db,
        ACERVO_SCOPE,
        async (trx) => {
          const obra = await new KyselyObraRepository(trx).buscarPorId(obraId);
          return obra ? { id: obra.id, titulo: obra.titulo.valor } : null;
        },
        { readOnly: true },
      ),
  };
}
