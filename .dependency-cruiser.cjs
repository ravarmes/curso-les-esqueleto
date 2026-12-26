// As fronteiras do monólito modular, conferidas no código (Capítulos 2 e 3). Rode com `npm run deps:check`.
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "modulo-so-pelo-publico",
      comment: "Um módulo só importa outro pelo diretório publico/ dele.",
      severity: "error",
      from: { path: "^packages/modules/([^/]+)/" },
      to: {
        path: "^packages/modules/([^/]+)/",
        pathNot: ["^packages/modules/$1/", "^packages/modules/[^/]+/publico/"],
      },
    },
    {
      name: "dominio-puro",
      comment: "dominio/ não importa infraestrutura/, fatias/, nem a biblioteca de HTTP ou de SQL.",
      severity: "error",
      from: { path: "^packages/modules/([^/]+)/dominio/" },
      to: { path: ["^packages/modules/$1/(infraestrutura|fatias|publico)/", "^node_modules/(kysely|hono|@hono|pg|@electric-sql)/"] },
    },
    {
      name: "fatia-nao-importa-infraestrutura",
      comment: "A fatia recebe o repositório pronto. Quem escolhe a implementação é o module.ts.",
      severity: "error",
      from: { path: "^packages/modules/[^/]+/fatias/", pathNot: "\\.test\\.ts$" },
      to: { path: "^packages/modules/[^/]+/infraestrutura/" },
    },
    {
      name: "fatia-nao-importa-fatia",
      comment: "O que duas fatias usam vai para o domínio ou para fatias/compartilhado.ts.",
      severity: "error",
      from: { path: "^packages/modules/([^/]+)/fatias/([^/]+)/", pathNot: "\\.test\\.ts$" },
      to: { path: "^packages/modules/$1/fatias/[^/]+/", pathNot: "^packages/modules/$1/fatias/$2/" },
    },
    {
      name: "nucleo-nao-conhece-modulos",
      comment: "packages/core e packages/contract não dependem de nenhum módulo.",
      severity: "error",
      from: { path: "^packages/(core|contract)/" },
      to: { path: "^packages/modules/" },
    },
    {
      name: "pacotes-nao-conhecem-apps",
      comment: "Nada em packages/ importa apps/.",
      severity: "error",
      from: { path: "^packages/" },
      to: { path: "^apps/" },
    },
    {
      name: "api-usa-modulo-pela-porta",
      comment: "A API só importa o module.ts ou o publico/ de cada módulo.",
      severity: "error",
      from: { path: "^apps/api-node/" },
      to: { path: "^packages/modules/[^/]+/", pathNot: ["^packages/modules/[^/]+/(publico/|module\\.ts$)"] },
    },
    {
      name: "front-nao-importa-backend",
      comment: "O front conhece a API só pelo contrato.",
      severity: "error",
      from: { path: "^apps/web/" },
      to: { path: "^(packages/(core|modules)|apps/api-node)/" },
    },
    {
      name: "producao-nao-importa-teste",
      comment: "Código de produção não importa testes nem dublês.",
      severity: "error",
      from: { path: "^(apps|packages)/", pathNot: "\\.test\\.tsx?$|/testing/" },
      to: { path: "\\.test\\.tsx?$|/testing/" },
    },
    {
      name: "sem-ciclos",
      comment: "Nenhum arquivo depende de si mesmo, nem dando a volta.",
      severity: "error",
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    // As bibliotecas de HTTP e de SQL ficam no grafo, como pontas, para a regra do domínio puro enxergá-las.
    exclude: { path: "^(?!node_modules/(kysely|hono|@hono|pg|@electric-sql)/).*(^|/)(node_modules|dist|scratch)/" },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default", "types"],
      extensions: [".ts", ".tsx", ".js", ".mjs"],
    },
  },
};
