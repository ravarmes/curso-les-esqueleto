import type { Pagina } from "@projeto/contract";
import { chamarApi } from "./http.ts";

/**
 * Junta as páginas de uma consulta do contrato, para uma lista de escolha não esconder o que ficou depois da primeira. O caminho pode levar
 * filtros: `/api/v1/exemplares?situacao=disponivel`.
 */
export async function todasAsPaginas<Item>(caminho: string): Promise<Item[]> {
  const itens: Item[] = [];
  let cursor: string | null = null;
  do {
    const pedido: string = `${caminho}${caminho.includes("?") ? "&" : "?"}limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`;
    const pagina: Pagina<Item> = await chamarApi("GET", pedido);
    itens.push(...pagina.itens);
    // A API que não lê o cursor devolveria a primeira página para sempre
    if (pagina.nextCursor !== null && pagina.nextCursor === cursor) throw new Error(`A API devolveu a mesma página duas vezes: ${pedido}`);
    cursor = pagina.nextCursor;
  } while (cursor);
  return itens;
}
