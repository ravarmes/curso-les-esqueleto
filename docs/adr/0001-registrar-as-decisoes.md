# ADR-0001: Registrar as decisões de arquitetura no repositório

- **Status**: Aceita
- **Data**: 2026-12-28

## Contexto

O motivo de uma decisão se perde quando fica só na conversa. Um colega que chega depois, ou o agente de IA, reabre a questão ou faz o
contrário sem saber.

## Decisão

Nós vamos registrar cada decisão de arquitetura num arquivo Markdown em `docs/adr/`, numerado, versionado com o código. Uma ADR aceita não
se edita: outra a substitui.

## Consequências

- Positivas: a pessoa e o agente leem o motivo no mesmo lugar em que leem o código.
- Negativas: a decisão que ninguém escreveu continua invisível. Escrever antes de implementar é disciplina, e nenhum comando confere.
