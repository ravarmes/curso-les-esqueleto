// A composição do módulo: liga cada fatia à sua rota e escolhe o repositório de verdade.
import type { ApiRouter, Mediator } from "@projeto/core";
import { registrarInserirObraEndpoint } from "./fatias/inserir-obra/endpoint.ts";
import { criarInserirObraHandler } from "./fatias/inserir-obra/handler.ts";
import type { ObraRepositoryFactory } from "./fatias/compartilhado.ts";
import { registrarVisualizarObraEndpoint } from "./fatias/visualizar-obra/endpoint.ts";
import { criarVisualizarObraHandler } from "./fatias/visualizar-obra/handler.ts";
import { KyselyObraRepository } from "./infraestrutura/kysely-obra-repository.ts";
// [novo:fatia] importações: o comando acrescenta acima desta linha

const repositorioDeObras: ObraRepositoryFactory = (trx) => new KyselyObraRepository(trx);

export function registrarAcervoModule(app: ApiRouter, mediator: Mediator): void {
  registrarInserirObraEndpoint(app, mediator, criarInserirObraHandler(repositorioDeObras));
  registrarVisualizarObraEndpoint(app, mediator, criarVisualizarObraHandler(repositorioDeObras));
  // [novo:fatia] registros: o comando acrescenta acima desta linha
}
