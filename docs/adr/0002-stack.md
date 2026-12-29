# ADR-0002: Node.js, TypeScript, Hono, Kysely, Zod, PostgreSQL, Vitest e React

- **Status**: Aceita
- **Data**: 2026-12-28

## Contexto

O laboratório ensina processo e arquitetura. Com uma stack por projeto, o tempo da disciplina iria para a instalação, e as verificações
automáticas não serviriam a todos.

## Decisão

Nós vamos usar Node.js 22 e TypeScript no projeto inteiro: Hono na API, Zod no contrato, Kysely e PostgreSQL no banco (PGlite, em
memória, na máquina de quem desenvolve), Vitest nos testes e React com Vite no front.

## Consequências

- Positivas: uma linguagem só, da tela ao banco. Ninguém instala banco para começar, e os testes rodam em segundos.
- Negativas: quem prefere outra linguagem aprende esta. Dependência nova é decisão de arquitetura e pede outra ADR.
