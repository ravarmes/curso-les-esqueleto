// O contrato leva dinheiro em centavos inteiros, para a soma não errar, e a tela mostra reais. A conversão mora aqui, dos dois lados.

/** 33000 aparece como "R$ 330,00". */
export function reais(centavos: number): string {
  return (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/**
 * O que a pessoa digitou, em centavos: "1.234,5" vira 123450. Em branco volta `undefined`, e o campo não vai no pedido. O que não dá para ler,
 * como "10.50" ou "dez", vai como foi digitado, para a API recusar e apontar o campo: o desconto opcional não pode sumir em silêncio. Nada vira
 * zero, que é um preço de verdade. Para somar na tela, use só o que passa em `Number.isInteger`.
 */
export function centavos(digitado: string): number | undefined {
  const limpo = digitado.replace(/R\$|\s/gi, "");
  if (limpo === "") return undefined;
  if (!/^-?(\d+|\d{1,3}(\.\d{3})+)(,\d{1,2})?$/.test(limpo)) return digitado as unknown as number;
  return Math.round(Number(limpo.replaceAll(".", "").replace(",", ".")) * 100);
}
