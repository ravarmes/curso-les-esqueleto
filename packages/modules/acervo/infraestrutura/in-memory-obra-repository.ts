// O repositório de memória: os testes de fatia rodam com ele, sem banco e em milissegundos.
import { ProblemError } from "@projeto/core";
import type { ObraProps } from "../dominio/obra.ts";
import type { ObraRepository } from "../dominio/obra-repository.ts";

export class InMemoryObraRepository implements ObraRepository {
  readonly #obras = new Map<string, ObraProps>();

  get quantidade(): number {
    return this.#obras.size;
  }

  async inserir(obra: ObraProps): Promise<void> {
    const { isbn } = obra;
    if (isbn && [...this.#obras.values()].some((outra) => outra.isbn?.ehIgualA(isbn))) {
      throw new ProblemError("isbn-ja-cadastrado", { detail: `Já existe uma obra com o ISBN ${isbn.valor}.` });
    }
    this.#obras.set(obra.id, obra);
  }

  async buscarPorId(obraId: string): Promise<ObraProps | null> {
    return this.#obras.get(obraId) ?? null;
  }
}
