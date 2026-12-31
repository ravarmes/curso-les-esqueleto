import { describe, expect, test } from "vitest";
import { centavos, reais } from "./dinheiro.ts";

describe("dinheiro", () => {
  test.each([["150", 15000], ["150,5", 15050], ["R$ 1.234,56", 123456], ["r$ 10", 1000], ["0", 0], ["-2,00", -200]])("%s vira %i centavos", (digitado, esperado) => {
    expect(centavos(digitado)).toBe(esperado);
  });

  test.each(["", "  ", "R$ "])("%j em branco não vai no pedido", (digitado) => {
    expect(centavos(digitado)).toBeUndefined();
  });

  test.each(["dez", "1,234", "10.50", "12.34,5"])("%j vai como foi digitado: a API recusa um texto até no campo opcional, em que um valor vazio passaria", (digitado) => {
    expect(centavos(digitado)).toBe(digitado);
  });

  test("na tela, em reais", () => {
    expect(reais(123456).replace(/\s/g, " ")).toBe("R$ 1.234,56");
  });
});
