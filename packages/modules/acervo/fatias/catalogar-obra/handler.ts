// Caso de uso acervo.catalogar-obra (spec 001, história 1).
import type { UseCase } from "@projeto/core";
import { type CatalogarObraInput, Obra, type ObraProps } from "../../dominio/obra.ts";
import { ACERVO_SCOPE, type ObraRepositoryFactory } from "../compartilhado.ts";

export type CatalogarObraCommand = CatalogarObraInput;

export function criarCatalogarObraHandler(repositoryFor: ObraRepositoryFactory): UseCase<CatalogarObraCommand, ObraProps> {
  return {
    name: "acervo.catalogar-obra",
    scope: ACERVO_SCOPE,
    allowedRoles: ["administrador"],
    handle: async ({ input, trx, emit }) => {
      const { props: obra } = Obra.catalogar(input);
      await repositoryFor(trx).inserir(obra);
      emit({
        action: "obra.catalogada",
        resourceType: "obra",
        resourceId: obra.id,
        changes: { titulo: obra.titulo.valor, isbn: obra.isbn?.valor ?? null },
      });
      return obra;
    },
  };
}
