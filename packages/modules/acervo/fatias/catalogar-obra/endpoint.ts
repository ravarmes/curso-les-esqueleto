// POST /api/v1/acervo/obras (operationId catalogarObra).
import { CatalogarObraRequestSchema } from "@projeto/contract";
import { type ApiRouter, type Mediator, parseInput, principalOf, readJsonBody, type UseCase } from "@projeto/core";
import type { ObraProps } from "../../dominio/obra.ts";
import { paraObraDto } from "../compartilhado.ts";
import type { CatalogarObraCommand } from "./handler.ts";

export function registrarCatalogarObraEndpoint(
  app: ApiRouter,
  mediator: Mediator,
  handler: UseCase<CatalogarObraCommand, ObraProps>,
): void {
  app.post("/api/v1/acervo/obras", async (c) => {
    const body = parseInput(CatalogarObraRequestSchema, await readJsonBody(c));
    const obra = await mediator.send(handler, body, { principal: principalOf(c), requestId: c.get("requestId") });
    return c.json(paraObraDto(obra), 201, { Location: `/api/v1/acervo/obras/${obra.id}` });
  });
}
