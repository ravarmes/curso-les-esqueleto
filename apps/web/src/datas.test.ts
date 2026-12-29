import { describe, expect, test } from "vitest";
import { dataEHora, dia, paraUtc } from "./datas.ts";

describe("datas", () => {
  test("a hora do campo vira UTC e volta para a tela na mesma hora local", () => {
    const utc = paraUtc("2027-03-01T09:00");
    expect(utc).toMatch(/^2027-03-01T\d\d:\d\d:00\.000Z$/);
    expect(dataEHora(utc)).toBe("01/03/2027, 09:00");
  });

  test("campo vazio ou incompleto não quebra a tela: vai vazio, e quem recusa é a API", () => {
    expect(paraUtc("")).toBe("");
    expect(paraUtc("2027-03")).not.toBe("Invalid Date");
    expect(paraUtc("amanhã")).toBe("");
  });
});

describe("dia sem hora", () => {
  test("aparece o mesmo dia que está no contrato, em qualquer fuso", () => {
    expect(dia("2027-03-01")).toBe("01/03/2027");
    expect(dia("2027-12-31")).toBe("31/12/2027");
  });
});
