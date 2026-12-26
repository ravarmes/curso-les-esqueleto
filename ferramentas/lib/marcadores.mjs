// Os comandos sabem onde escrever por linhas de comentário com um marcador: [novo:modulo], [novo:fatia] e
// [exemplo:inicio] … [exemplo:fim].
import { ErroDeUso } from "./projeto.mjs";

export function quebraDe(texto) {
  return texto.includes("\r\n") ? "\r\n" : "\n";
}

/** Insere as linhas logo acima do marcador, com o recuo dele e a quebra de linha do arquivo. */
export function inserirAntesDoMarcador(texto, marcador, linhas, arquivo = "o arquivo") {
  const quebra = quebraDe(texto);
  const todas = texto.split(quebra);
  const onde = todas.findIndex((linha) => linha.includes(marcador));
  if (onde === -1) {
    throw new ErroDeUso(
      `A linha com o marcador "${marcador}" sumiu de ${arquivo}, e é nela que o comando se localiza.\n` +
        `Escreva de volta um comentário com esse texto no lugar em que as novas linhas entram. Nada foi alterado.`,
    );
  }
  const recuo = /^\s*/.exec(todas[onde])[0];
  todas.splice(onde, 0, ...linhas.map((linha) => (linha === "" ? "" : recuo + linha)));
  return todas.join(quebra);
}

/** Tira do texto cada trecho entre [exemplo:inicio] e [exemplo:fim], com as duas linhas do marcador. */
export function cortarExemplo(texto, arquivo = "o arquivo") {
  const quebra = quebraDe(texto);
  const ficam = [];
  let dentro = false;
  for (const linha of texto.split(quebra)) {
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
  const limpo = ficam.join(quebra).replaceAll(new RegExp(`(${quebra}){3,}`, "g"), quebra + quebra);
  return limpo.trimEnd() + quebra;
}
