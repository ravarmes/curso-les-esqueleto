import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { DOCUMENTO, escreverExemplo } from "./exemplo-de-fatia.mjs";
import { RAIZ } from "./lib/projeto.mjs";

test("o exemplo guardado para o agente é o código do módulo de exemplo. Mudou o módulo? Rode node ferramentas/exemplo-de-fatia.mjs", () => {
  expect(readFileSync(join(RAIZ, DOCUMENTO), "utf8").replaceAll("\r\n", "\n")).toBe(escreverExemplo());
});
