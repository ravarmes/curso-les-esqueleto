// npm run novo:modulo -- <nome> <nome>…: cria o módulo de cada contexto (atividade 10), com a role e o schema dele no banco.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { inserirAntesDoMarcador, quebraDe } from "./lib/marcadores.mjs";
import { formas, validarNome } from "./lib/nomes.mjs";
import { comando, ErroDeUso, mostrarMudancas, Mudancas, RAIZ, rodar, rodarNpm } from "./lib/projeto.mjs";

await comando(async (args) => {
  if (args.length === 0) throw new ErroDeUso("Use: npm run novo:modulo -- <nome> <nome>…\nExemplo: npm run novo:modulo -- circulacao acervo");
  const modulos = args.map(conferirNome);
  const repetido = modulos.find(({ kebab }, i) => modulos.findIndex((outro) => outro.kebab === kebab) !== i);
  if (repetido) throw new ErroDeUso(`O nome ${repetido.kebab} veio duas vezes. Nada foi alterado.`);

  const mudancas = new Mudancas();
  const primeira = proximaMigration();
  const migrations = modulos.map((nome, i) => `contracts/db/migrations/${String(primeira + i).padStart(4, "0")}_${nome.snake}.sql`);
  modulos.forEach((nome, i) => {
    criarArquivos(mudancas, nome, migrations[i]);
    ligarNoProjeto(mudancas, nome);
  });
  mostrarMudancas(mudancas.gravar());

  console.log(`\nLigando ${modulos.length === 1 ? "o pacote novo" : "os pacotes novos"} (npm install)...`);
  const { codigo, saida } = await rodarNpm(["install", "--no-audit", "--no-fund"]);
  if (codigo !== 0) throw new ErroDeUso(`O npm install falhou; rode-o de novo antes de seguir.\n\n${saida}`);
  console.log("Conferindo o projeto inteiro (npm run verificar)...");
  const verificacao = await rodar(["ferramentas/verificar.mjs"]);
  console.log(verificacao.codigo === 0 ? "Tudo verde." : `\n${verificacao.saida}`);

  console.log(`
${modulos.length === 1 ? `O módulo ${modulos[0].kebab} está criado` : `${modulos.length} módulos criados: ${modulos.map(({ kebab }) => kebab).join(", ")}`}. Agora:
  1. Escreva as tabelas (atividade 10) em:
${migrations.map((caminho) => `       ${caminho}`).join("\n")}
     Confira o SQL com npm test -- migrations. O modelo do banco sai com npm run banco.
  2. As rotas da API entram uma fatia por vez, na atividade 11, em contracts/openapi/paths/<modulo>.yaml.
  3. Cada módulo é um contexto do VargasCode IACASE, com o mesmo nome. Confira na tabela Módulos do AGENTS.md.`);
  return verificacao.codigo;
});

function conferirNome(texto) {
  const conferido = validarNome(texto);
  if (!conferido.ok) {
    const dica = conferido.sugestao ? `\nTente: ${conferido.sugestao}` : "";
    throw new ErroDeUso(`"${texto}" não serve como nome de módulo: ${conferido.motivo}. Nada foi alterado.${dica}`);
  }
  const nome = formas(conferido.nome);
  if (existsSync(join(RAIZ, "packages/modules", nome.kebab))) {
    throw new ErroDeUso(`O módulo ${nome.kebab} já existe em packages/modules/${nome.kebab}. Nada foi alterado.`);
  }
  return nome;
}

function proximaMigration() {
  const numeros = readdirSync(join(RAIZ, "contracts/db/migrations")).map((arquivo) => Number(/^(\d{4})_/.exec(arquivo)?.[1] ?? 0));
  return Math.max(0, ...numeros) + 1;
}

function criarArquivos(mudancas, nome, migration) {
  const pasta = `packages/modules/${nome.kebab}`;
  const role = `mod_${nome.snake}`;

  mudancas.criar(
    `${pasta}/package.json`,
    `${JSON.stringify(
      {
        name: `@projeto/module-${nome.kebab}`,
        private: true,
        type: "module",
        exports: { "./publico": "./publico/index.ts", "./module": "./module.ts" },
        dependencies: { "@projeto/contract": "*", "@projeto/core": "*", kysely: "^0.28.2" },
      },
      null,
      2,
    )}\n`,
  );
  // O Git não guarda pasta vazia: o .gitkeep sai quando entrar o primeiro arquivo.
  mudancas.criar(`${pasta}/dominio/.gitkeep`, "");
  mudancas.criar(`${pasta}/infraestrutura/.gitkeep`, "");

  mudancas.criar(
    `${pasta}/fatias/compartilhado.ts`,
    `// O que as fatias do módulo ${nome.frase} têm em comum: a role e o schema e, conforme o módulo cresce, a fábrica do
// repositório e a tradução do domínio para o contrato.
import type { ModuleScope } from "@projeto/core";

export const ${nome.constante}_SCOPE: ModuleScope = { role: "${role}", searchPath: "${nome.snake}" };
`,
  );

  mudancas.criar(
    `${pasta}/publico/index.ts`,
    `// A fachada do módulo ${nome.frase}: a única porta por onde outro módulo entra.
// Declare aqui a interface ${nome.pascal}Facade, só com o que outro módulo precisa perguntar ou avisar, e a função que a cria.
export {};
`,
  );

  mudancas.criar(
    `${pasta}/module.ts`,
    `// A composição do módulo ${nome.frase}: liga cada fatia à sua rota e escolhe o repositório de verdade.
import type { ApiRouter, Mediator } from "@projeto/core";
// [novo:fatia] importações: o comando acrescenta acima desta linha

export function registrar${nome.pascal}Module(app: ApiRouter, mediator: Mediator): void {
  // [novo:fatia] registros: o comando acrescenta acima desta linha
}
`,
  );

  mudancas.criar(
    `packages/contract/src/${nome.kebab}.ts`,
    `// O contrato do módulo ${nome.frase} em Zod. Os mesmos campos e limites estão em contracts/openapi/components/schemas.yaml.
export {};
`,
  );

  mudancas.criar(
    `contracts/openapi/paths/${nome.kebab}.yaml`,
    `# ${nome.frase} (role ${role}, schema ${nome.snake}). Uma chave por rota; o openapi.yaml aponta para cada uma:
#
#   paths:
#     /api/v1/${nome.kebab}:             (ou /api/v1/${nome.kebab}/<recurso>, se o módulo tiver mais de um)
#       $ref: ./paths/${nome.kebab}.yaml#/<chave>
#
# Cada operação leva um operationId com o nome do caso de uso: a fatia inserir-emprestimo procura inserirEmprestimo.
#
# Uma operação inteira, para copiar. Tire o # e troque os nomes; os esquemas ficam em components/schemas.yaml.
#
#emprestimos:
#  post:
#    operationId: inserirEmprestimo
#    tags: [${nome.kebab}]
#    summary: Empresta um exemplar a um aluno
#    description: |
#      Restrito a \`bibliotecaria\`. Recusa com \`/problems/multa-pendente\` e \`/problems/exemplar-indisponivel\`.
#    security:
#      - cookieAuth: []
#      - bearerAuth: []
#    parameters:
#      - $ref: ../components/common.yaml#/parameters/CsrfToken    # só em quem grava
#      - $ref: ../components/common.yaml#/parameters/RequestId
#    requestBody:                                                 # só em quem recebe dados
#      required: true
#      content:
#        application/json:
#          schema:
#            $ref: ../components/schemas.yaml#/InserirEmprestimoRequest
#    responses:
#      '201':
#        description: Empréstimo registrado.
#        headers:
#          X-Request-Id:
#            $ref: ../components/common.yaml#/headers/RequestId
#        content:
#          application/json:
#            schema:
#              $ref: ../components/schemas.yaml#/Emprestimo
#      '400':
#        $ref: ../components/common.yaml#/responses/ValidationError
#      '401':
#        $ref: ../components/common.yaml#/responses/Unauthenticated
#      '403':
#        $ref: ../components/common.yaml#/responses/Forbidden
#      '404':                                                     # o que não existe
#        $ref: ../components/common.yaml#/responses/NotFound
#      '409':                                                     # a regra de negócio que recusou
#        $ref: ../components/common.yaml#/responses/Conflict
#      '500':
#        $ref: ../components/common.yaml#/responses/InternalError
#      '503':                                                     # o sistema de fora que não respondeu
#        $ref: ../components/common.yaml#/responses/ServiceUnavailable
`,
  );

  mudancas.criar(
    migration,
    `-- Módulo ${nome.frase}: a role, o schema e as tabelas dele.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '${role}') THEN
    CREATE ROLE ${role} NOLOGIN;
  END IF;
END
$$;

-- \`app\` é quem a API usa; quem conecta é o dono do banco, e precisa da concessão para vestir a role.
GRANT ${role} TO app;
GRANT ${role} TO CURRENT_USER WITH INHERIT FALSE, SET TRUE;

CREATE SCHEMA IF NOT EXISTS ${nome.snake};
GRANT USAGE ON SCHEMA ${nome.snake} TO ${role};

-- Todo caso de uso que grava deixa rastro, com a role do próprio módulo.
GRANT USAGE ON SCHEMA auditoria TO ${role};
GRANT INSERT ON auditoria.eventos TO ${role};

-- As tabelas do módulo entram aqui, com o schema no nome e a concessão só do que as fatias usam: UPDATE onde uma delas muda a linha, e
-- DELETE onde uma a apaga de verdade.
--
-- CREATE TABLE ${nome.snake}.<tabela> (
--   id        uuid        PRIMARY KEY,
--   criado_em timestamptz NOT NULL DEFAULT now()
-- );
-- GRANT SELECT, INSERT ON ${nome.snake}.<tabela> TO ${role};
`,
  );
}

function ligarNoProjeto(mudancas, nome) {
  const pacote = `@projeto/module-${nome.kebab}`;

  mudancas.editar("apps/api-node/package.json", (texto) => {
    const manifesto = JSON.parse(texto);
    manifesto.dependencies = Object.fromEntries(
      Object.entries({ ...manifesto.dependencies, [pacote]: "*" }).sort(([a], [b]) => (a < b ? -1 : 1)),
    );
    return `${JSON.stringify(manifesto, null, 2)}\n`.replaceAll("\n", quebraDe(texto));
  });

  const composicao = "apps/api-node/src/modulos.ts";
  const registrar = `registrar${nome.pascal}Module`;
  mudancas.editar(composicao, (t) =>
    inserirAntesDoMarcador(t, "[novo:modulo] importações", [`import { ${registrar} } from "${pacote}/module";`], composicao),
  );
  mudancas.editar(composicao, (t) =>
    inserirAntesDoMarcador(t, "[novo:modulo] registros", [`${registrar}(app, mediator);`], composicao),
  );

  const contrato = "packages/contract/src/index.ts";
  mudancas.editar(contrato, (t) =>
    inserirAntesDoMarcador(t, "[novo:modulo] exportações", [`export * from "./${nome.kebab}.ts";`], contrato),
  );

  const openapi = "contracts/openapi/openapi.yaml";
  mudancas.editar(openapi, (t) =>
    inserirAntesDoMarcador(t, "[novo:modulo] tags", [`- name: ${nome.kebab}`, `  description: Módulo ${nome.frase}`], openapi),
  );

  // Uma linha a mais na tabela de roles, depois da última. Se o aluno reescreveu o arquivo, a tabela não faz falta.
  mudancas.editar("contracts/db/README.md", (texto) => {
    const quebra = quebraDe(texto);
    const linhas = texto.split(quebra);
    const ultima = linhas.findLastIndex((linha) => /^\|.*`mod_/.test(linha));
    if (ultima !== -1) {
      linhas.splice(ultima + 1, 0, `| ${nome.frase} | \`mod_${nome.snake}\` | \`${nome.snake}\` | o que a migration dele concede |`);
    }
    return linhas.join(quebra);
  });
}
