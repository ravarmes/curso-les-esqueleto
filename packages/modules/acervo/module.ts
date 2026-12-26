// A composição do módulo: liga cada fatia à sua rota e escolhe o repositório de verdade.
import type { ApiRouter, Mediator } from "@projeto/core";
import { registrarCatalogarObraEndpoint } from "./fatias/catalogar-obra/endpoint.ts";
import { criarCatalogarObraHandler } from "./fatias/catalogar-obra/handler.ts";
import type { ObraRepositoryFactory } from "./fatias/compartilhado.ts";
import { registrarConsultarObraEndpoint } from "./fatias/consultar-obra/endpoint.ts";
import { criarConsultarObraHandler } from "./fatias/consultar-obra/handler.ts";
import { KyselyObraRepository } from "./infraestrutura/kysely-obra-repository.ts";
// [novo:fatia] importações: o comando acrescenta acima desta linha

const repositorioDeObras: ObraRepositoryFactory = (trx) => new KyselyObraRepository(trx);

export function registrarAcervoModule(app: ApiRouter, mediator: Mediator): void {
  registrarCatalogarObraEndpoint(app, mediator, criarCatalogarObraHandler(repositorioDeObras));
  registrarConsultarObraEndpoint(app, mediator, criarConsultarObraHandler(repositorioDeObras));
  // [novo:fatia] registros: o comando acrescenta acima desta linha
}
