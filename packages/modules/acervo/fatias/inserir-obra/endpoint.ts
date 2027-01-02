// POST /api/v1/acervo/obras (operationId inserirObra).
import { InserirObraRequestSchema } from "@projeto/contract";
import { type ApiRouter, type Mediator, parseInput, principalOf, readJsonBody, type UseCase } from "@projeto/core";
import type { ObraProps } from "../../dominio/obra.ts";
import { paraObraDto } from "../compartilhado.ts";
import type { InserirObraCommand } from "./handler.ts";

export function registrarInserirObraEndpoint(
  app: ApiRouter,
  mediator: Mediator,
  handler: UseCase<InserirObraCommand, ObraProps>,
): void {
  app.post("/api/v1/acervo/obras", async (c) => {
    const body = parseInput(InserirObraRequestSchema, await readJsonBody(c));
    const obra = await mediator.send(handler, body, { principal: principalOf(c), requestId: c.get("requestId") });
    return c.json(paraObraDto(obra), 201, { Location: `/api/v1/acervo/obras/${obra.id}` });
  });
}
