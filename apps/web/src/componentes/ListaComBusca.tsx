import { type ChangeEvent, type KeyboardEvent, useEffect, useState } from "react";
import { Campo, type Opcao } from "./Campo.tsx";

interface Props {
  readonly rotulo: string;
  /** O rótulo do campo de busca, com o que se pode escrever nele: "Buscar aluno por nome ou matrícula". */
  readonly busca: string;
  /** Todas as opções. Vieram em páginas? Junte-as com `todasAsPaginas`, de `api/paginas.ts`. */
  readonly opcoes: readonly Opcao[];
  readonly valor: string;
  readonly aoMudar: (valor: string) => void;
  /**
   * Para a lista que não cabe na tela, como a de alunos: quem filtra é a API. A peça avisa o termo no começo, com "", e a cada mudança, e a tela
   * troca as `opcoes`. A resposta de um termo antigo pode chegar depois da do novo: quem a descarta é o `useConsulta`.
   */
  readonly aoBuscar?: (termo: string) => void;
  /** Com `aoBuscar`: a API ainda não respondeu. Sem isto, a peça diz "Nada encontrado" antes da resposta. */
  readonly buscando?: boolean;
  readonly erro?: string | undefined;
  readonly dica?: string;
  /** Para a linha que a pessoa acabou de acrescentar. */
  readonly autoFocus?: boolean;
}

/**
 * O campo "Lista com busca" do Documento de Requisitos: o que se escreve em cima encurta a lista de baixo. A escolha é da tela: depois de gravar,
 * o `valor` que volta a `""` limpa a escolha e a busca, e o `reset()` do formulário não alcança nenhuma das duas.
 */
export function ListaComBusca({ rotulo, busca, opcoes, valor, aoMudar, aoBuscar, buscando = false, erro, dica, autoFocus }: Props) {
  const [procurado, setProcurado] = useState("");
  const [anterior, setAnterior] = useState(valor);
  if (valor !== anterior) {
    setAnterior(valor);
    if (valor === "") setProcurado("");
  }
  useEffect(() => {
    aoBuscar?.(procurado.trim());
  }, [procurado]);
  // Quem filtra é a API, e a resposta pode vir sem a escolhida. Ela continua à vista: senão, a tela grava uma pessoa que ninguém vê.
  const atual = opcoes.find((opcao) => opcao.valor === valor);
  const [escolhida, setEscolhida] = useState(atual);
  if (atual && (atual.valor !== escolhida?.valor || atual.texto !== escolhida.texto)) setEscolhida(atual);
  const foraDaLista = !atual && valor !== "" && escolhida?.valor === valor ? [escolhida] : [];
  const palavras = paraBuscar(procurado).split(/\s+/).filter(Boolean);
  const achadas = aoBuscar ? opcoes : opcoes.filter(({ texto }) => palavras.every((palavra) => paraBuscar(texto).includes(palavra)));
  return (
    <>
      <div>
        <Campo
          rotulo={busca}
          type="search"
          autoFocus={autoFocus}
          value={procurado}
          onChange={(evento: ChangeEvent<HTMLInputElement>) => setProcurado(evento.target.value)}
          // O Enter aqui enviaria o formulário pela metade
          onKeyDown={(evento: KeyboardEvent) => evento.key === "Enter" && evento.preventDefault()}
        />
        <p className="dica" aria-live="polite">
          {palavras.length > 0 && !buscando && (achadas.length === 0 ? "Nada encontrado. Confira o que você escreveu." : `Na lista abaixo: ${achadas.length}.`)}
        </p>
      </div>
      <Campo
        rotulo={rotulo}
        {...(dica ? { dica } : {})}
        erro={erro}
        value={valor}
        onChange={(evento: ChangeEvent<HTMLSelectElement>) => aoMudar(evento.target.value)}
        // A já escolhida continua na lista: a busca não a desfaz
        opcoes={[...foraDaLista, ...opcoes.filter((opcao) => opcao === atual || achadas.includes(opcao))]}
      />
    </>
  );
}

/** "oleo" acha "Óleo", e "98765432100", o CPF 987.654.321-00. */
const paraBuscar = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/[\p{M}./()-]/gu, "")
    .toLowerCase();
