# Tarefas: [CONTEXTO]

**Entrada**: [spec.md](spec.md) e [plan.md](plan.md)

Em **Regra**, a pessoa aprova o teste antes do código. Em **Apoio**, teste e código vêm juntos.

## UCnn · [Caso de uso]

### Atividade 12: o código, com o teste antes

- [ ] T001 **Regra** · [agregado] em `packages/modules/[modulo]/dominio/`, com os dois lados de cada limite (`[1.1]`, `[1.2]`)
- [ ] T002 **Regra** · `npm run novo:fatia -- [modulo]/[caso-de-uso]`: a operação, com os aceitos e as recusas, e o repositório em memória (`[1.1]` a `[1.3]`)
- [ ] T003 **Apoio** · repositório em Kysely, com o teste no banco, e o caminho pela API (`[1.1]`)
- [ ] T004 **Apoio** · [a consulta que a tela usa, ou o outro módulo, ou o sistema de fora] (`[1.1]`)

### Atividade 13: a tela

- [ ] T005 **Regra** · a tela em `apps/web/src/paginas/`, com uma situação para cada critério em `apps/api-node/src/dados-de-teste.ts` (`[1.1]` a `[1.3]`)

### Atividade 14: a verificação

- [ ] T006 Revisão em conversa nova, UCnn como `Implementada` e `npm run verificar` verde
