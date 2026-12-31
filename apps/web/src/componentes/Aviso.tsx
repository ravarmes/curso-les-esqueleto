/**
 * A recusa que não é de um campo, com o motivo que a API mandou. Fica logo acima do botão em que a pessoa clicou, dentro do formulário: o
 * `useEnvio` leva o foco até ela, e é isso que a traz para a vista.
 */
export function Aviso({ texto }: { readonly texto: string | null | undefined }) {
  return texto ? (
    <p className="aviso" role="alert" tabIndex={-1}>
      {texto}
    </p>
  ) : null;
}
