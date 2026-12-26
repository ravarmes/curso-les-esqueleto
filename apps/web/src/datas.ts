// O contrato fala em UTC, e a tela, na hora de quem a usa. A conversão mora aqui, dos dois lados.

/**
 * O valor de um `<input type="datetime-local">`, que é hora local sem fuso, no formato do contrato. Vazio ou incompleto volta
 * como `""`: a API recusa e diz o campo, como nos outros.
 */
export function paraUtc(valorDoCampo: string): string {
  const data = new Date(valorDoCampo);
  return Number.isNaN(data.getTime()) ? "" : data.toISOString();
}

/** Uma data do contrato para ler na tela: "01/03/2027, 09:00". */
export function dataEHora(utc: string): string {
  return new Date(utc).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}
