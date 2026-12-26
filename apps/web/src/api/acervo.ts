import type { CatalogarObraRequest, ObraDto } from "@projeto/contract";
import { chamarApi } from "./http.ts";

export function catalogarObra(obra: CatalogarObraRequest): Promise<ObraDto> {
  return chamarApi("POST", "/api/v1/acervo/obras", obra);
}

export function consultarObra(obraId: string): Promise<ObraDto> {
  return chamarApi("GET", `/api/v1/acervo/obras/${encodeURIComponent(obraId)}`);
}
