// node ferramentas/exemplo-de-fatia.mjs: escreve docs/agente/exemplo-de-fatia.md, com o código do módulo de exemplo. O módulo sai do projeto na
// atividade 07, e o agente de IA continua a ter de onde copiar o jeito. Sai junto com o exemplo; o documento fica.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { comando, ehOComando, RAIZ } from "./lib/projeto.mjs";

export const DOCUMENTO = "docs/agente/exemplo-de-fatia.md";

const MODULO = "packages/modules/acervo";
const PARTES = [
  ["O domínio", "O construtor é privado, `catalogar` confere as regras, e o objeto de valor recusa o que não serve.", [`${MODULO}/dominio/obra.test.ts`, `${MODULO}/dominio/obra.ts`, `${MODULO}/dominio/obra-repository.ts`]],
  ["A fatia", "O teste vai da rota ao repositório em memória. O handler não conhece HTTP, e o endpoint não conhece regra.", [`${MODULO}/fatias/catalogar-obra/catalogar-obra.test.ts`, `${MODULO}/fatias/catalogar-obra/handler.ts`, `${MODULO}/fatias/catalogar-obra/endpoint.ts`, `${MODULO}/fatias/compartilhado.ts`]],
  ["O banco", "O teste de integração confere só o que depende do banco: a ida e a volta, a unicidade e o que a role pode.", [`${MODULO}/infraestrutura/acervo.integration.test.ts`, `${MODULO}/infraestrutura/kysely-obra-repository.ts`, `${MODULO}/infraestrutura/in-memory-obra-repository.ts`]],
  ["O módulo por fora", "A fachada diz o que outro módulo pode perguntar, e o `module.ts` liga as fatias às rotas.", [`${MODULO}/publico/index.ts`, `${MODULO}/module.ts`]],
  ["A tela", "O teste confere o pedido que sai e cada recusa, com a API de mentira.", ["apps/web/src/api/acervo.ts", "apps/web/src/paginas/Acervo.test.tsx", "apps/web/src/paginas/Acervo.tsx"]],
];

export function escreverExemplo(raiz = RAIZ) {
  const ancora = (titulo) => titulo.toLowerCase().replaceAll(" ", "-");
  return [
    "# Uma fatia inteira, para copiar o jeito",
    "",
    "<!-- Gerado por node ferramentas/exemplo-de-fatia.mjs, do módulo de exemplo. Não edite. -->",
    "",
    "É o caso de uso *Catalogar obra*, do módulo de exemplo do esqueleto. O módulo sai do projeto na atividade 07, e o código dele fica guardado aqui. Leia só a",
    "parte da sua tarefa. Copie o jeito, e não os nomes: `Obra`, `acervo` e a `spec 001` são do exemplo.",
    "",
    "| Parte | O que olhar |",
    "|---|---|",
    ...PARTES.map(([titulo, nota]) => `| [${titulo}](#${ancora(titulo)}) | ${nota} |`),
    ...PARTES.flatMap(([titulo, , arquivos]) => [
      "",
      `## ${titulo}`,
      ...arquivos.flatMap((caminho) => ["", `### \`${caminho}\``, "", caminho.endsWith(".tsx") ? "```tsx" : "```ts", readFileSync(join(raiz, caminho), "utf8").replaceAll("\r\n", "\n").trimEnd(), "```"]),
    ]),
    "",
  ].join("\n");
}

if (ehOComando(import.meta.filename)) {
  await comando(() => {
    writeFileSync(join(RAIZ, DOCUMENTO), escreverExemplo());
    console.log(`Escrito: ${DOCUMENTO}`);
  });
}
