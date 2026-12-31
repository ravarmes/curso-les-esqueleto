import { describe, expect, test } from "vitest";
import { lerConfiguracao } from "./configuracao.ts";

describe("configuração da API", () => {
  test("na sua máquina, sobe sem configurar nada e só escuta o próprio computador", () => {
    expect(lerConfiguracao({}, false)).toEqual({
      producao: false,
      databaseUrl: "pglite://memory",
      porta: 3000,
      endereco: "127.0.0.1",
      origensPermitidas: [],
    });
  });

  test("em produção, sem DATABASE_URL ou com o banco em memória, a partida falha e diz o que configurar", () => {
    expect(() => lerConfiguracao({}, true)).toThrow(/DATABASE_URL/);
    expect(() => lerConfiguracao({ DATABASE_URL: "  " }, true)).toThrow(/DATABASE_URL/);
    expect(() => lerConfiguracao({ DATABASE_URL: "pglite://memory" }, true)).toThrow(/DATABASE_URL/);
    // Quem preencheu o .env e rodou npm start precisa saber por que ele não foi lido.
    expect(() => lerConfiguracao({}, true)).toThrow(/\.env.*npm run conta:criar/s);
  });

  test("em produção, a conexão agrupada para a partida antes de tocar no banco", () => {
    expect(() => lerConfiguracao({ DATABASE_URL: "postgresql://dono:x@ep-1-pooler.neon.tech/neondb" }, true)).toThrow(/-pooler/);
  });

  test("em produção, escuta todos os endereços, na porta que a hospedagem mandar", () => {
    const config = lerConfiguracao({ DATABASE_URL: "postgresql://dono:x@banco/projeto", PORT: "10000" }, true);
    expect(config).toMatchObject({ endereco: "0.0.0.0", porta: 10000 });
  });

  test("das origens do front fica só o que o navegador manda; endereço incompleto e porta inválida são recusados", () => {
    const { origensPermitidas } = lerConfiguracao({ ORIGENS_PERMITIDAS: "https://a.github.io/loja/, http://localhost:5173 ," }, false);
    expect(origensPermitidas).toEqual(["https://a.github.io", "http://localhost:5173"]);
    for (const errada of ["a.github.io", "localhost:5173", "*"]) {
      expect(() => lerConfiguracao({ ORIGENS_PERMITIDAS: errada }, false), errada).toThrow(/ORIGENS_PERMITIDAS/);
    }
    expect(() => lerConfiguracao({ PORT: "abc" }, false)).toThrow(/PORT/);
  });
});
