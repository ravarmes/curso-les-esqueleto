import { type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes, useId } from "react";

interface Comum {
  readonly rotulo: string;
  readonly dica?: string;
  /** A mensagem que a API devolveu para este campo. */
  readonly erro?: string | undefined;
}

export interface Opcao {
  readonly valor: string;
  readonly texto: string;
}

type Texto = InputHTMLAttributes<HTMLInputElement> & { readonly linhas?: undefined; readonly opcoes?: undefined };
type TextoLongo = TextareaHTMLAttributes<HTMLTextAreaElement> & { readonly linhas: number; readonly opcoes?: undefined };
type Selecao = SelectHTMLAttributes<HTMLSelectElement> & { readonly opcoes: readonly Opcao[]; readonly linhas?: undefined };

/** Rótulo, controle, dica e erro, ligados para o leitor de tela. `linhas` faz um texto longo, e `opcoes`, uma seleção. */
export function Campo({ rotulo, dica, erro, ...controle }: Comum & (Texto | TextoLongo | Selecao)) {
  const id = useId();
  const acessivel = {
    id,
    "aria-invalid": erro ? true : undefined,
    "aria-describedby": [dica && `${id}-dica`, erro && `${id}-erro`].filter(Boolean).join(" ") || undefined,
  };
  let elemento;
  if (controle.opcoes !== undefined) {
    const { opcoes, linhas: _, ...resto } = controle;
    elemento = (
      // Quem passa `value` controla a escolha; os outros começam em "Escolha…"
      <select {...(resto.value === undefined ? { defaultValue: "" } : {})} {...resto} {...acessivel}>
        <option value="">Escolha…</option>
        {opcoes.map(({ valor, texto }) => (
          <option key={valor} value={valor}>
            {texto}
          </option>
        ))}
      </select>
    );
  } else if (controle.linhas !== undefined) {
    const { linhas, opcoes: _, ...resto } = controle;
    elemento = <textarea rows={linhas} {...resto} {...acessivel} />;
  } else {
    const { linhas: _, opcoes: __, ...resto } = controle;
    elemento = <input {...resto} {...acessivel} />;
  }
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      {elemento}
      {dica && (
        <p className="dica" id={`${id}-dica`}>
          {dica}
        </p>
      )}
      {erro && (
        <p className="erro" id={`${id}-erro`}>
          {erro}
        </p>
      )}
    </div>
  );
}
