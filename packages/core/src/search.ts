// A busca por texto como a pessoa espera: "souza fabio" acha "Fábio de Souza".
import { type RawBuilder, sql, type SqlBool } from "kysely";

/**
 * O que a busca ignora depois de separar o acento da letra: os acentos e os sinais de um CPF. A mesma expressão serve aqui e no banco: se
 * um lado tira um acento que o outro guarda, "Dvořák" não acha "Dvořák".
 */
const IGNORED = "[\\u0300-\\u036f./()-]";

/** Sem acentos, sem os sinais de um CPF e em minúsculas. No repositório em memória, compare os dois lados assim. */
export function forSearch(text: string): string {
  return text
    .normalize("NFD")
    .replace(new RegExp(IGNORED, "g"), "")
    .toLowerCase();
}

/**
 * Para o `where` do Kysely: a coluna tem todas as palavras do termo, em qualquer ordem, sem distinguir acento nem maiúscula. O CPF é
 * achado com ou sem os pontos. O termo vazio não filtra nada. É `strpos`, e não `LIKE`, porque o `%` que a pessoa digita é texto.
 */
export function containsText(column: string, term: string): RawBuilder<SqlBool> {
  const words = forSearch(term).split(/\s+/).filter(Boolean);
  if (words.length === 0) return sql<SqlBool>`true`;
  const plain = sql`lower(regexp_replace(normalize(${sql.ref(column)}, NFD), ${IGNORED}, '', 'g'))`;
  return sql<SqlBool>`(${sql.join(
    words.map((word) => sql`strpos(${plain}, ${word}) > 0`),
    sql` and `,
  )})`;
}
