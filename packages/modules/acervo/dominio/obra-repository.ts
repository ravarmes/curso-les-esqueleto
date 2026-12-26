// A porta do repositório: o domínio diz do que precisa, e a infraestrutura implementa (Capítulo 2, Seção 2.9).
import type { ObraProps } from "./obra.ts";

export interface ObraRepository {
  /** Recusa com `isbn-ja-cadastrado` a segunda obra com o mesmo ISBN. */
  inserir(obra: ObraProps): Promise<void>;
  buscarPorId(obraId: string): Promise<ObraProps | null>;
}
