# Constituição do projeto

Os princípios que toda spec, todo plano e todo código deste repositório seguem. As regras do dia a dia estão no
`AGENTS.md`, na raiz.

## I. O contrato vem antes do código

A rota, o campo, o erro e a tabela nascem em `contracts/`. O código recusa o que o contrato não declara. Se falta algo,
o contrato muda primeiro.

## II. O módulo é uma fronteira

Um módulo por contexto delimitado. Um módulo fala com outro só pela fachada em `publico/`, e cada um tem o próprio
schema e a própria role no banco. O domínio não conhece HTTP nem SQL.

## III. O teste vem antes, e o critério não se enfraquece

Todo critério `[n.n]` tem um teste que o cita e que falhou antes de o código existir. Quando um teste falha, o código
está errado ou a spec está errada. Ninguém apaga nem afrouxa um critério para o teste passar.

## IV. O nome é o do negócio

Os nomes são os da linguagem ubíqua em `docs/dominio.md`: português, sem acento, iguais no contrato, no código e no
banco. Nome de padrão e de infraestrutura técnica fica em inglês.

## V. O agente propõe, e a pessoa decide

O agente rascunha a spec e escreve o código. Quem aprova o critério, lê o diff e responde pelo sistema é quem assina o
projeto.

## Governança

Mudar um princípio exige uma ADR em `docs/adr/`. Um plano que não cumpre um princípio não segue para as tarefas.

**Versão**: 1.0.0
