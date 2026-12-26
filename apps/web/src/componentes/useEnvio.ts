import { useState } from "react";
import { ApiProblemError } from "../api/http.ts";

export interface Falha {
  /** O que a API recusou em cada campo; `autores.1` aparece em `autores`. */
  readonly campos: Readonly<Record<string, string>>;
  /** O que não pertence a nenhum campo da tela. */
  readonly geral: string | null;
}

const SEM_FALHA: Falha = { campos: {}, geral: null };

/**
 * Envia um formulário e guarda o que a API recusou. `camposDoErro` liga um erro de negócio ao campo dele, como
 * `limite-de-credito-excedido` a `valor`.
 */
export function useEnvio(camposDoErro: Readonly<Record<string, string>> = {}) {
  const [enviando, setEnviando] = useState(false);
  const [falha, setFalha] = useState<Falha>(SEM_FALHA);

  async function enviar(acao: () => Promise<void>): Promise<void> {
    setEnviando(true);
    setFalha(SEM_FALHA);
    try {
      await acao();
    } catch (erro) {
      setFalha(lerFalha(erro, camposDoErro));
    } finally {
      setEnviando(false);
    }
  }
  return { enviando, falha, enviar };
}

export function lerFalha(erro: unknown, camposDoErro: Readonly<Record<string, string>> = {}): Falha {
  if (!(erro instanceof ApiProblemError)) throw erro;
  const doNegocio = camposDoErro[erro.codigo];
  if (doNegocio) return { campos: { [doNegocio]: erro.message }, geral: null };
  if (erro.campos.length === 0) return { campos: {}, geral: erro.message };
  const campos: Record<string, string> = {};
  for (const { field, message } of erro.campos) campos[field.split(".")[0]!] ??= message;
  return { campos, geral: null };
}
