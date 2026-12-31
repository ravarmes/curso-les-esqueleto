// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import "../testing/api.ts";
import { useConsulta } from "./useConsulta.ts";
import { useEnvio } from "./useEnvio.ts";

/** Uma consulta que só responde quando o teste manda. */
function aCaminho() {
  let chegar = (_carros: string) => {};
  let recusar = (_erro: Error) => {};
  const resposta = new Promise<string>((ok, falha) => ((chegar = ok), (recusar = falha)));
  return { buscar: () => resposta, chegar, recusar };
}

describe("a consulta que a pessoa refaz", () => {
  test("a resposta da anterior, se chega depois, não troca o que a nova mostrou", async () => {
    const { result } = renderHook(() => useConsulta<string>());
    const maria = aCaminho();
    const joao = aCaminho();
    await act(async () => {
      const antiga = result.current.consultar(maria.buscar);
      const nova = result.current.consultar(joao.buscar);
      joao.chegar("os carros do João");
      await nova;
      maria.chegar("os carros da Maria");
      await antiga;
    });
    expect(result.current.dados).toBe("os carros do João");
  });

  test("a recusa da anterior também não aparece; a da última, sim", async () => {
    const { result } = renderHook(() => useConsulta<string>());
    const maria = aCaminho();
    const joao = aCaminho();
    await act(async () => {
      const antiga = result.current.consultar(maria.buscar);
      const nova = result.current.consultar(joao.buscar);
      maria.recusar(new Error("não há Maria"));
      await expect(antiga).resolves.toBeUndefined();
      joao.recusar(new Error("não há João"));
      await expect(nova).rejects.toThrow("não há João");
    });
  });

  test("o que está na tela fica até a resposta nova; esquecer tira na hora e abandona a que está a caminho", async () => {
    const { result } = renderHook(() => useConsulta<string>());
    await act(() => result.current.consultar(async () => "os carros da Maria"));
    const joao = aCaminho();
    let nova = Promise.resolve();
    act(() => void (nova = result.current.consultar(joao.buscar)));
    expect(result.current.dados).toBe("os carros da Maria");
    act(() => result.current.esquecer());
    expect(result.current.dados).toBeNull();
    await act(async () => {
      joao.chegar("os carros do João");
      await nova;
    });
    expect(result.current.dados).toBeNull();
  });
});

describe("a consulta dentro do enviar", () => {
  const usarOsDois = () => renderHook(() => ({ envio: useEnvio([]), consulta: useConsulta<string>() })).result;

  test("a tela continua esperando enquanto a última não responde, mesmo que a anterior já tenha respondido", async () => {
    const tela = usarOsDois();
    const maria = aCaminho();
    const joao = aCaminho();
    for (const { buscar } of [maria, joao]) await act(async () => void tela.current.envio.enviar(() => tela.current.consulta.consultar(buscar)));
    await act(async () => maria.chegar("os carros da Maria"));
    expect(tela.current.envio.enviando).toBe(true);
    await act(async () => joao.chegar("os carros do João"));
    expect(tela.current.envio.enviando).toBe(false);
    expect(tela.current.consulta.dados).toBe("os carros do João");
  });

  test("a consulta que responde não reabre o botão com a gravação ainda a caminho", async () => {
    const tela = usarOsDois();
    const carros = aCaminho();
    const gravacao = aCaminho();
    await act(async () => void tela.current.envio.enviar(() => tela.current.consulta.consultar(carros.buscar)));
    await act(async () => void tela.current.envio.enviar(async () => void (await gravacao.buscar())));
    await act(async () => carros.chegar("os carros da Maria"));
    expect(tela.current.envio.enviando).toBe(true);
    await act(async () => gravacao.chegar("gravado"));
    expect(tela.current.envio.enviando).toBe(false);
  });

  test("esquecer libera a tela na hora, sem esperar a consulta abandonada", async () => {
    const tela = usarOsDois();
    const maria = aCaminho();
    await act(async () => void tela.current.envio.enviar(() => tela.current.consulta.consultar(maria.buscar)));
    expect(tela.current.envio.enviando).toBe(true);
    await act(async () => tela.current.consulta.esquecer());
    expect(tela.current.envio.enviando).toBe(false);
    // A recusa que chega depois não derruba o teste nem aparece
    await act(async () => maria.recusar(new Error("não há Maria")));
    expect(tela.current.envio.falha.geral).toBeNull();
  });
});
