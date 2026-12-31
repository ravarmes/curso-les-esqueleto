import { useRef, useState } from "react";

/**
 * O resultado de uma consulta que a pessoa refaz antes de a anterior responder: outro cliente, outro filtro, a lista depois de gravar. Só a última
 * vale. A resposta atrasada é descartada, e a recusa também: senão, os carros de um cliente aparecem com o nome do outro. Trocou o cliente? Chame
 * `esquecer()` antes: se a consulta nova for recusada, o que está na tela é do anterior.
 */
export function useConsulta<T>() {
  const [dados, setDados] = useState<T | null>(null);
  const abandonar = useRef(() => {});

  /** Chame dentro do `enviar`, do `useEnvio`: é ele que mostra a recusa. O que está na tela fica até a resposta chegar. */
  async function consultar(buscar: () => Promise<T>): Promise<void> {
    abandonar.current();
    let vale = true;
    // A abandonada termina na hora, e não quando a resposta dela chegar: o `enviando`, do `useEnvio`, é só de quem ainda se espera.
    const abandonada = new Promise<void>((terminar) => {
      abandonar.current = () => {
        vale = false;
        terminar();
      };
    });
    const respondida = buscar().then(
      (resposta) => {
        if (vale) setDados(resposta);
      },
      (erro: unknown) => {
        if (vale) throw erro;
      },
    );
    await Promise.race([respondida, abandonada]);
  }

  /** Tira o resultado da tela e abandona a consulta que está a caminho: a pessoa começou outra coisa. */
  function esquecer(): void {
    abandonar.current();
    setDados(null);
  }

  return { dados, consultar, esquecer };
}
