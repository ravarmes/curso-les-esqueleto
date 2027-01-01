// A composição do módulo: liga cada fatia à sua rota e escolhe o repositório de verdade.
import type { ApiRouter, Mediator } from "@projeto/core";
import { registrarIncluirObraEndpoint } from "./fatias/incluir-obra/endpoint.ts";
import { criarIncluirObraHandler } from "./fatias/incluir-obra/handler.ts";
import type { ObraRepositoryFactory } from "./fatias/compartilhado.ts";
import { registrarVisualizarObraEndpoint } from "./fatias/visualizar-obra/endpoint.ts";
import { criarVisualizarObraHandler } from "./fatias/visualizar-obra/handler.ts";
import { KyselyObraRepository } from "./infraestrutura/kysely-obra-repository.ts";
// [novo:fatia] importações: o comando acrescenta acima desta linha

const repositorioDeObras: ObraRepositoryFactory = (trx) => new KyselyObraRepository(trx);

export function registrarAcervoModule(app: ApiRouter, mediator: Mediator): void {
  registrarIncluirObraEndpoint(app, mediator, criarIncluirObraHandler(repositorioDeObras));
  registrarVisualizarObraEndpoint(app, mediator, criarVisualizarObraHandler(repositorioDeObras));
  // [novo:fatia] registros: o comando acrescenta acima desta linha
}
