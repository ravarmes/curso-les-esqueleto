import { IdSchema, paginaDe } from "@projeto/contract";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { decodeCursor, encodeCursor, toPage } from "./cursor.ts";
import { newUuidV7 } from "./ids.ts";

describe("identificadores e paginação", () => {
  test("UUIDv7 é único e cresce, mesmo com milhares no mesmo milissegundo", () => {
    const ids = Array.from({ length: 10_000 }, () => newUuidV7(1_800_000_000_000));
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(ids);
    expect(ids[0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  test("a página corta no limite e devolve o cursor; a última não tem próximo", () => {
    const linhas = [{ id: newUuidV7() }, { id: newUuidV7() }, { id: newUuidV7() }];
    const pagina = toPage(linhas, 2);
    expect(pagina.itens).toEqual(linhas.slice(0, 2));
    expect(decodeCursor(pagina.nextCursor!)).toEqual({ id: linhas[1]!.id });
    expect(toPage(linhas, 3).nextCursor).toBeNull();
    // O front lê a página pelo contrato: os nomes têm de ser os mesmos
    expect(paginaDe(z.object({ id: IdSchema })).parse(pagina)).toEqual(pagina);
  });

  test("cursor adulterado é 400", () => {
    for (const ruim of ["", "???", encodeCursor("nao-e-uuid"), Buffer.from("null").toString("base64url")]) {
      expect(() => decodeCursor(ruim)).toThrow(expect.objectContaining({ code: "validation-error" }));
    }
  });
});
