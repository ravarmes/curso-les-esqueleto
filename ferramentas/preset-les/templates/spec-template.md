# Especificação: [CAPACIDADE, com o nome do negócio]

**Pasta**: `specs/[NNN-nome-da-capacidade]/`
**Data**: [AAAA-MM-DD]
**Módulo**: `[modulo]` (`packages/modules/[modulo]`) · schema `[modulo]` (role `mod_[modulo]`)

## Histórias e critérios de aceite

<!--
Uma história por caso de uso do documento de casos de uso (DES). A situação é Especificada enquanto falta código. Com todos os
critérios testados, ela vira Implementada, e o `npm run verificar` passa a cobrar cada um: é a palavra que ele lê.
O número do critério é história.critério. O que só se confere olhando a tela leva (tela) logo depois do número.
-->

### História 1 · [Nome do caso de uso]

**Situação**: Especificada
**Ator**: [quem usa, com o papel de `packages/contract/src/papeis.ts`]

**Fluxo principal**

1. [passo do DES]

**Fluxos alternativos**

- **1a.** [o que pode dar errado no passo 1 e o que o sistema faz]

**Critérios de aceite**

- **[1.1]** **Dado** [situação inicial, com valores], **quando** [ação ou chamada da API], **então** [resultado que se
  confere: código HTTP, estado, valor] (`RN-nn`).

## Regras de negócio

- `RN-nn`: [a regra, copiada do documento de requisitos]

## Casos de borda

- [valor-limite, repetição, dois pedidos ao mesmo tempo] (`[1.1]`).

## Contrato

- `contracts/openapi/paths/[modulo].yaml`: operações [operationId].
- `contracts/db/migrations/[NNNN_modulo].sql`: tabelas [schema.tabela].

## Fora do escopo

- [o que o leitor esperaria encontrar aqui e não está]
