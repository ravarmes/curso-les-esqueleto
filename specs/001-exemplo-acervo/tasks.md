# Tarefas: Acervo

**Entrada**: [spec.md](spec.md) e [plan.md](plan.md)

## Fase 1: contrato e banco

- [x] T001 Declarar `catalogarObra` e `consultarObra` em `contracts/openapi/paths/acervo.yaml`, com os esquemas e o erro `isbn-ja-cadastrado`.
- [x] T002 Criar a role, o schema e a tabela em `contracts/db/migrations/0002_acervo.sql`.

## Fase 2: domínio

- [x] T003 Escrever `dominio/obra.test.ts` e fazer `Obra`, `TituloDaObra` e `Isbn` passarem (`[1.1]`, `[1.2]`).

## Fase 3: fatias

- [x] T004 Fatia `catalogar-obra`: teste, handler e endpoint (`[1.1]` a `[1.4]`).
- [x] T005 Fatia `consultar-obra`: teste, handler e endpoint (`[2.1]`, `[2.2]`).
- [x] T006 Repositório em Kysely e teste com o PostgreSQL (`[1.1]`, `[1.3]`, `[2.1]`).

## Fase 4: tela e verificação

- [x] T007 Tela do Acervo em `apps/web`: catalogar e consultar, com cada recusa ao lado do campo ou no alto do formulário.
- [x] T008 `npm run verificar` verde, e o UC01 e o UC02 marcados como `Implementada`.
