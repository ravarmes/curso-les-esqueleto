import { type InputHTMLAttributes, type TextareaHTMLAttributes, useId } from "react";

interface Comum {
  readonly rotulo: string;
  readonly dica?: string;
  /** A mensagem que a API devolveu para este campo. */
  readonly erro?: string | undefined;
}

type Props = Comum &
  (({ readonly linhas: number } & TextareaHTMLAttributes<HTMLTextAreaElement>) | ({ readonly linhas?: undefined } & InputHTMLAttributes<HTMLInputElement>));

/** Rótulo, controle, dica e erro, ligados para o leitor de tela. */
export function Campo({ rotulo, dica, erro, ...controle }: Props) {
  const id = useId();
  const acessivel = {
    id,
    "aria-invalid": erro ? true : undefined,
    "aria-describedby": [dica && `${id}-dica`, erro && `${id}-erro`].filter(Boolean).join(" ") || undefined,
  };
  let elemento;
  if (controle.linhas !== undefined) {
    const { linhas, ...resto } = controle;
    elemento = <textarea rows={linhas} {...resto} {...acessivel} />;
  } else {
    const { linhas: _, ...resto } = controle;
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
