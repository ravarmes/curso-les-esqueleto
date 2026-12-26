# Tarefas: [CAPACIDADE]

**Entrada**: [spec.md](spec.md) e [plan.md](plan.md)

## Fase 1: contrato e banco

- [ ] T001 [operação e erros em contracts/openapi/paths/[modulo].yaml e tabelas na migration; ou "nada a mudar"]

## Fase 2: domínio

- [ ] T002 Teste e código de [agregado] em packages/modules/[modulo]/dominio/ (`[1.1]`)

## Fase 3: fatia

- [ ] T003 `npm run novo:fatia -- [modulo]/[caso-de-uso]`, com o primeiro critério no teste (`[1.1]`)
- [ ] T004 [um critério por tarefa: o teste que falha, e o código que o faz passar]

<!-- A recusa que o domínio já faz nasce verde na fatia. Para ver que o teste prova algo, desfaça a regra por um instante e veja-o falhar. -->

- [ ] T005 Repositório em Kysely, com o teste no banco (`[1.1]`)

## Fase 4: tela e verificação

- [ ] T006 Tela em apps/web/src/paginas/ ([critérios de tela])
- [ ] T007 História marcada como Implementada na spec, e `npm run verificar` verde
