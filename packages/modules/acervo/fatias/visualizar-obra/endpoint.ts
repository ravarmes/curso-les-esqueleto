// GET /api/v1/acervo/obras/{obraId} (operationId visualizarObra).
import { ObraIdParamsSchema } from "@projeto/contract";
import { type ApiRouter, type Mediator, parseInput, principalOf, type UseCase } from "@projeto/core";
import type { ObraProps } from "../../dominio/obra.ts";
import { paraObraDto } from "../compartilhado.ts";
import type { VisualizarObraQuery } from "./handler.ts";

export function registrarVisualizarObraEndpoint(
  app: ApiRouter,
  mediator: Mediator,
  handler: UseCase<VisualizarObraQuery, ObraProps>,
): void {
  app.get("/api/v1/acervo/obras/:obraId", async (c) => {
    const params = parseInput(ObraIdParamsSchema, c.req.param());
    const obra = await mediator.send(handler, params, { principal: principalOf(c), requestId: c.get("requestId") });
    return c.json(paraObraDto(obra));
  });
}
