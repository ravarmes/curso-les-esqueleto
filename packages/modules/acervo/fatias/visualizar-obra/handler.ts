// Caso de uso acervo.visualizar-obra (spec 001, UC02).
import { ProblemError, type UseCase } from "@projeto/core";
import type { ObraProps } from "../../dominio/obra.ts";
import { ACERVO_SCOPE, type ObraRepositoryFactory } from "../compartilhado.ts";

export interface VisualizarObraQuery {
  readonly obraId: string;
}

export function criarVisualizarObraHandler(repositoryFor: ObraRepositoryFactory): UseCase<VisualizarObraQuery, ObraProps> {
  return {
    name: "acervo.visualizar-obra",
    scope: ACERVO_SCOPE,
    readOnly: true,
    allowedRoles: ["administrador", "usuario"],
    handle: async ({ input, trx }) => {
      const obra = await repositoryFor(trx).buscarPorId(input.obraId);
      if (!obra) {
        throw new ProblemError("not-found", { detail: "Obra não encontrada no acervo." });
      }
      return obra;
    },
  };
}
