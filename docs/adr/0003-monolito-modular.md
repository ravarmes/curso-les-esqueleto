# ADR-0003: Monólito modular, com um módulo por contexto delimitado

- **Status**: Aceita
- **Data**: 2026-12-28

## Contexto

Microsserviços trazem rede, várias implantações e transação distribuída, um custo que uma equipe pequena não paga. Um monólito sem
fronteiras acaba com tudo ligado a tudo, e mudar uma regra quebra outra longe dela.

## Decisão

Nós vamos construir um processo só, dividido em módulos, um para cada contexto de `docs/dominio.md`. Um módulo só fala com outro pela
fachada pública dele (`publico/`). Por dentro, o módulo se divide em uma fatia por caso de uso, e o domínio não conhece HTTP nem SQL.

## Consequências

- Positivas: uma implantação só. O `npm run verificar` recusa o import que fura a fronteira.
- Negativas: pedir um dado a outro módulo exige uma pergunta na fachada dele, mesmo quando um `JOIN` pareceria mais curto.
