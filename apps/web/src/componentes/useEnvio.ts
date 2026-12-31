import { useEffect, useRef, useState } from "react";
import { ApiProblemError } from "../api/http.ts";

export interface Falha {
  /** O que a API recusou em cada campo; `autores.1` aparece em `autores`. */
  readonly campos: Readonly<Record<string, string>>;
  /** O que não pertence a nenhum campo da tela. */
  readonly geral: string | null;
}

const SEM_FALHA: Falha = { campos: {}, geral: null };

/**
 * Envia um formulário e guarda o que a API recusou. `camposDaTela` são os campos que o formulário mostra: a recusa de
 * qualquer outro vai para `geral`, para nunca sumir. `camposDoErro` liga um erro de negócio ao campo dele, como
 * `limite-de-credito-excedido` a `valor`. Depois da recusa, o foco vai para o primeiro campo errado do formulário ou, se não há
 * nenhum, para o `<Aviso>`. O formulário com linhas declara o caminho de cada uma, como `itens.1.quantidade`.
 */
export function useEnvio(camposDaTela: readonly string[], camposDoErro: Readonly<Record<string, string>> = {}) {
  const [enviando, setEnviando] = useState(false);
  const [falha, setFalha] = useState<Falha>(SEM_FALHA);
  const [recusas, setRecusas] = useState(0);
  const onde = useRef<Element | null>(null);
  // Uma consulta pode responder com a gravação ainda a caminho: o botão só volta quando não falta nenhuma resposta.
  const aCaminho = useRef(0);

  // Quem usa leitor de tela ouve a mensagem; quem usa o teclado já está no lugar de corrigir; e a recusa que ficou fora da vista aparece.
  useEffect(() => {
    if (recusas === 0) return;
    const alvo = Object.keys(falha.campos).length > 0 ? '[aria-invalid="true"]' : '[role="alert"]';
    onde.current?.querySelector<HTMLElement>(alvo)?.focus();
    // Só a recusa nova leva o foco: apagar a mensagem de um campo não pode tirar a pessoa de onde ela está.
  }, [recusas]);

  async function enviar(acao: () => Promise<void>): Promise<void> {
    // Em volta do botão ou do campo de onde a pessoa enviou. Depois daqui o botão fica desabilitado, e o navegador pode tirar o foco dele. O
    // segundo passo de um cancelamento não tem formulário; e o Safari não põe o foco no botão clicado: nele, vale a página toda.
    const origem = document.activeElement;
    onde.current = origem?.closest("form") ?? origem?.closest("section") ?? document.body;
    aCaminho.current += 1;
    setEnviando(true);
    setFalha(SEM_FALHA);
    try {
      await acao();
    } catch (erro) {
      setFalha(lerFalha(erro, camposDaTela, camposDoErro));
      setRecusas((quantas) => quantas + 1);
    } finally {
      aCaminho.current -= 1;
      setEnviando(aCaminho.current > 0);
    }
  }
  /**
   * Sem nada, apaga tudo: é para quando os campos mudam de lugar, como ao remover uma linha. Com o nome de um campo, apaga a mensagem
   * dele e o aviso: é para quando a tela o preenche, como na busca por nome, e a recusa era do que estava ali antes.
   */
  const limpar = (campo?: string) =>
    setFalha((atual) => {
      if (campo === undefined) return SEM_FALHA;
      const { [campo]: _, ...outros } = atual.campos;
      return { campos: outros, geral: null };
    });
  return { enviando, falha, enviar, limpar };
}

export function lerFalha(erro: unknown, camposDaTela: readonly string[], camposDoErro: Readonly<Record<string, string>> = {}): Falha {
  if (!(erro instanceof ApiProblemError)) throw erro;
  const doNegocio = camposDoErro[erro.codigo];
  if (doNegocio) return { campos: { [doNegocio]: erro.message }, geral: null };
  if (erro.campos.length === 0) return { campos: {}, geral: erro.message };
  const campos: Record<string, string> = {};
  const foraDaTela: string[] = [];
  for (const { field, message } of erro.campos) {
    const campo = camposDaTela.includes(field) ? field : field.split(".")[0]!;
    if (camposDaTela.includes(campo)) campos[campo] ??= message;
    else foraDaTela.push(`${field}: ${message}`);
  }
  return { campos, geral: foraDaTela.length > 0 ? `${erro.message} ${foraDaTela.join("; ")}` : null };
}
