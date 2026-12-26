// Os comandos sabem onde escrever por linhas de comentário com um marcador: [novo:modulo], [novo:fatia] e
// [exemplo:inicio] … [exemplo:fim].
import { ErroDeUso } from "./projeto.mjs";

/** A quebra de linha que o arquivo mais usa. */
export function quebraDe(texto) {
  const crlf = texto.split("\r\n").length - 1;
  return crlf > texto.split("\n").length - 1 - crlf ? "\r\n" : "\n";
}

/** As linhas, cada uma com a quebra que já tinha: um editor pode ter misturado LF e CRLF no mesmo arquivo. */
function linhasDe(texto) {
  return texto.split(/(?<=\n)/);
}

/** Insere as linhas logo acima do marcador, com o recuo dele e a quebra de linha do arquivo. */
export function inserirAntesDoMarcador(texto, marcador, linhas, arquivo = "o arquivo") {
  return inserirAntes(texto, (linha) => linha.includes(marcador), linhas, () => {
    throw new ErroDeUso(
      `A linha com o marcador "${marcador}" sumiu de ${arquivo}, e é nela que o comando se localiza.\n` +
        `Escreva de volta um comentário com esse texto no lugar em que as novas linhas entram. Nada foi alterado.`,
    );
  });
}

/** O mesmo, acima da primeira linha que `achar` reconhece. */
export function inserirAntes(texto, achar, linhas, seNaoAchar) {
  const todas = linhasDe(texto);
  const onde = todas.findIndex(achar);
  if (onde === -1) return seNaoAchar();
  const recuo = /^[ \t]*/.exec(todas[onde])[0];
  const quebra = quebraDe(texto);
  todas.splice(onde, 0, ...linhas.map((linha) => (linha === "" ? "" : recuo + linha) + quebra));
  return todas.join("");
}

/** Tira do texto cada trecho entre [exemplo:inicio] e [exemplo:fim], com as duas linhas do marcador. */
export function cortarExemplo(texto, arquivo = "o arquivo") {
  const ficam = [];
  let dentro = false;
  for (const linha of linhasDe(texto)) {
    if (linha.includes("[exemplo:inicio]")) {
      if (dentro) throw new ErroDeUso(`Em ${arquivo}, um [exemplo:inicio] vem antes do [exemplo:fim] anterior.`);
      dentro = true;
    } else if (linha.includes("[exemplo:fim]")) {
      if (!dentro) throw new ErroDeUso(`Em ${arquivo}, há um [exemplo:fim] sem o [exemplo:inicio].`);
      dentro = false;
    } else if (!dentro) {
      ficam.push(linha);
    }
  }
  if (dentro) throw new ErroDeUso(`Em ${arquivo}, falta o [exemplo:fim].`);
  // O corte pode deixar duas linhas em branco seguidas ou uma sobra no fim do arquivo.
  const limpo = ficam.join("").replace(/(\r?\n)(?:\r?\n){2,}/g, "$1$1");
  return limpo.trimEnd() + quebraDe(texto);
}
