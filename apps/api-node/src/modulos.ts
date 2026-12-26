// Os módulos do sistema e a ligação entre eles. É aqui, e só aqui, que um módulo recebe a fachada de outro.
import type { AnyDatabase, ApiRouter, Mediator } from "@projeto/core";
// [exemplo:inicio]
import { registrarAcervoModule } from "@projeto/module-acervo/module";
// [exemplo:fim]
// [novo:modulo] importações: o comando acrescenta acima desta linha

export interface ContextoDosModulos {
  readonly app: ApiRouter;
  readonly mediator: Mediator;
  /** Para criar a fachada em processo de um módulo e entregá-la a outro. */
  readonly db: AnyDatabase;
}

export function registrarModulos({ app, mediator }: ContextoDosModulos): void {
  // [exemplo:inicio]
  registrarAcervoModule(app, mediator);
  // [exemplo:fim]
  // [novo:modulo] registros: o comando acrescenta acima desta linha
}
