// O que as fatias do módulo têm em comum: a role e o schema, o repositório que recebem e a tradução para o contrato.
import type { ObraDto } from "@projeto/contract";
import type { ModuleScope } from "@projeto/core";
import type { Kysely } from "kysely";
import type { ObraProps } from "../dominio/obra.ts";
import type { ObraRepository } from "../dominio/obra-repository.ts";

export const ACERVO_SCOPE: ModuleScope = { role: "mod_acervo", searchPath: "acervo" };

/** Cria o repositório dentro da transação do caso de uso. Quem escolhe a implementação é o module.ts. */
export type ObraRepositoryFactory = (trx: Kysely<unknown>) => ObraRepository;

export function paraObraDto(obra: ObraProps): ObraDto {
  return {
    id: obra.id,
    titulo: obra.titulo.valor,
    autores: [...obra.autores],
    assunto: obra.assunto,
    isbn: obra.isbn?.valor ?? null,
    criadoEm: obra.criadoEm,
  };
}
