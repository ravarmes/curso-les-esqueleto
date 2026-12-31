import type { CatalogarObraRequest, ObraDto } from "@projeto/contract";
import { chamarApi, faltou } from "./http.ts";

export function catalogarObra(obra: CatalogarObraRequest): Promise<ObraDto> {
  return chamarApi("POST", "/api/v1/acervo/obras", obra);
}

export async function consultarObra(obraId: string): Promise<ObraDto> {
  if (obraId === "") throw faltou("obraId", "informe o identificador");
  return chamarApi("GET", `/api/v1/acervo/obras/${encodeURIComponent(obraId)}`);
}
