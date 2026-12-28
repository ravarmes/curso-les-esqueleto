// Nomes de módulo e de fatia: o do negócio, em português, sem acento, em minúsculas e com hífen entre as palavras.
const FORMATO = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const TAMANHO_MAXIMO = 40;

const DO_NUCLEO = new Set([
  "app", "auditoria", "auth", "compartilhado", "comum", "contract", "contrato", "core", "dominio", "exemplo", "fatias",
  "health", "index", "infraestrutura", "module", "papeis", "problemas", "public", "publico", "testing",
]);

// As palavras reservadas do PostgreSQL: um schema com esse nome obrigaria a usar aspas em toda consulta.
const DO_POSTGRESQL = new Set(
  (
    "all analyse analyze and any array as asc asymmetric authorization binary both case cast check collate collation " +
    "column concurrently constraint create cross default deferrable desc distinct do else end except false fetch for " +
    "foreign freeze from full grant group having ilike in initially inner intersect into is isnull join lateral leading " +
    "left like limit localtime localtimestamp natural not notnull null offset on only or order outer overlaps placing " +
    "primary references returning right select similar some symmetric table tablesample then to trailing true union " +
    "unique user using variadic verbose when where window with"
  ).split(" "),
);

/** Confere o nome e, quando está errado, sugere a forma certa. */
export function validarNome(texto) {
  const nome = String(texto ?? "").trim();
  if (nome === "") return { ok: false, sugestao: null, motivo: "faltou o nome" };
  const sugestao = emKebab(nome);
  if (!FORMATO.test(nome)) {
    return {
      ok: false,
      sugestao: sugestao && motivoDaReserva(sugestao) === null ? sugestao : null,
      motivo: "use só minúsculas, sem acento, com hífen entre as palavras",
    };
  }
  const reserva = motivoDaReserva(nome);
  if (reserva) return { ok: false, sugestao: null, motivo: reserva };
  if (nome.length > TAMANHO_MAXIMO) {
    return { ok: false, sugestao: null, motivo: `use no máximo ${TAMANHO_MAXIMO} caracteres` };
  }
  return { ok: true, nome };
}

/** O mesmo nome nas grafias que o código usa: `ordem-de-servico` vira `OrdemDeServico`, `ordem_de_servico`… */
export function formas(nome) {
  const palavras = nome.split("-");
  const pascal = palavras.map((p) => p[0].toUpperCase() + p.slice(1)).join("");
  return {
    kebab: nome,
    pascal,
    camel: pascal[0].toLowerCase() + pascal.slice(1),
    snake: palavras.join("_"),
    constante: palavras.join("_").toUpperCase(),
    frase: palavras.join(" ").replace(/^./, (letra) => letra.toUpperCase()),
  };
}

/** "Circulação" vira `circulacao`. Devolve null quando não sobra uma letra. */
export function emKebab(texto, tamanho = TAMANHO_MAXIMO) {
  const nome = texto
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^[-0-9]+|-+$/g, "")
    .slice(0, tamanho)
    .replace(/-+$/, "");
  return FORMATO.test(nome) ? nome : null;
}

function motivoDaReserva(nome) {
  if (DO_NUCLEO.has(nome)) return `"${nome}" já é usado pelo esqueleto; escolha o nome que o negócio usa`;
  if (DO_POSTGRESQL.has(nome)) {
    return `"${nome}" é palavra reservada do PostgreSQL; use o nome do negócio em português, como "pedidos" ou "clientes"`;
  }
  return null;
}
