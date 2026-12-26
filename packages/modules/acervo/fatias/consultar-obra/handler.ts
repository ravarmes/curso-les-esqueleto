// Caso de uso acervo.consultar-obra (spec 001, história 2).
import { ProblemError, type UseCase } from "@projeto/core";
import type { ObraProps } from "../../dominio/obra.ts";
import { ACERVO_SCOPE, type ObraRepositoryFactory } from "../compartilhado.ts";

export interface ConsultarObraQuery {
  readonly obraId: string;
}

export function criarConsultarObraHandler(repositoryFor: ObraRepositoryFactory): UseCase<ConsultarObraQuery, ObraProps> {
  return {
    name: "acervo.consultar-obra",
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
