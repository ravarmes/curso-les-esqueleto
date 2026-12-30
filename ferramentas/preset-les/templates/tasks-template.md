# Tarefas: [CONTEXTO]

**Entrada**: [spec.md](spec.md) e [plan.md](plan.md)

## Fase 1: contrato e banco

- [ ] T001 [operação e erros em contracts/openapi/paths/[modulo].yaml e tabelas na migration; se nada muda, a tarefa sai]

## Fase 2: domínio

- [ ] T002 Teste e código de [agregado] em packages/modules/[modulo]/dominio/ (`[1.1]`)

## Fase 3: repositório e fatia

- [ ] T003 Repositório em Kysely, com o teste no banco (`[1.1]`)
- [ ] T004 `npm run novo:fatia -- [modulo]/[caso-de-uso]`, que traz os critérios da spec; completar o primeiro (`[1.1]`)
- [ ] T005 [os outros critérios, um por tarefa ou juntos quando o mesmo código os fecha: o teste que falha, e o código que o faz passar]

<!-- A recusa que o domínio já faz nasce verde na fatia. Para ver que o teste prova algo, desfaça a regra por um instante e veja-o falhar. -->

- [ ] T006 [só se o plano pedir: a prova de um `RNFnn`, como a medição da busca com mil obras]

## Fase 4: tela e verificação

- [ ] T007 Tela em apps/web/src/paginas/ ([os passos do fluxo principal e cada recusa]) e, em `apps/api-node/src/dados-de-teste.ts`, uma situação para cada critério que ela mostra
- [ ] T008 Caso de uso marcado como Implementada na spec, a única linha dela que muda aqui, e `npm run verificar` verde
