# ADR-0002: Node.js, TypeScript, Hono, Kysely, Zod, PostgreSQL, Vitest e React

- **Status**: Aceita
- **Data**: 2026-12-28

## Contexto

O processo pede atenção ao negócio, aos contratos e aos testes. Montar a stack do zero em cada projeto tiraria tempo disso, e as
verificações automáticas teriam de ser refeitas a cada vez.

## Decisão

Nós vamos usar Node.js 22 e TypeScript no projeto inteiro: Hono na API, Zod no contrato, Kysely e PostgreSQL no banco (PGlite, em
memória, na máquina de quem desenvolve), Vitest nos testes e React com Vite no front. O teste de tela usa a Testing Library e o jsdom, que simula
o navegador dentro do Node.

## Consequências

- Positivas: uma linguagem só, da tela ao banco. Ninguém instala banco para começar, e os testes rodam em segundos.
- Negativas: quem prefere outra linguagem aprende esta. Dependência nova é decisão de arquitetura e pede outra ADR.
