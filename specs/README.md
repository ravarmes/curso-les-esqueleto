# Especificações (atividades 07 e 11)

Uma pasta por **contexto delimitado**, como "Circulação", numerada em sequência: `specs/NNN-<contexto>/`. Dentro dela:

| Arquivo | O que diz | Quem escreve |
|---|---|---|
| `spec.md` | o que o sistema faz: os casos de uso do contexto, com os critérios de aceite | nasce no VargasCode IACASE, na atividade 07; o `npm run specs` só copia para cá |
| `plan.md` | como será construído: contratos, fronteiras, o que a API responde e onde cada critério é testado | o agente escreve na atividade 11, você confere |
| `tasks.md` | em que ordem | o agente escreve na atividade 11, você confere |

O `plan.md` e o `tasks.md` são um por contexto, com uma seção para cada caso de uso: `## UC01 · Incluir Empréstimo`. É por essas seções e pelas tarefas marcadas
que o `npm run atividade` sabe em que ponto está cada um.

## Mudou alguma coisa?

- **Mudou o que a pessoa percebe** ao usar o sistema: uma regra, uma mensagem, uma recusa. Mude o caso de uso no IACASE e rode `npm run specs`.
- **Mudou só a construção**: uma rota, uma tabela. Mude o `plan.md`, e o contrato, se for o caso.
- **Mudou uma classe do domínio**: um atributo que faltou, uma entidade que virou objeto de valor. Mude o Diagrama de Classes no IACASE
  e rode `npm run specs`.

No fim de cada `spec.md` estão as regras de negócio que os critérios citam e os requisitos não funcionais que pesam nela, inclusive os
que valem para o sistema todo. As classes e os estados ficam em `docs/analise/classes.md` e `docs/dominio.md`.

O `spec.md` não se edita à mão: o `npm run verificar` recusa a spec que não é igual ao IACASE. A exceção é a linha **Situação**:

- `Especificada`: aprovado, ainda sem código. Critério sem teste é só informação.
- `Implementada`: todo critério tem teste. A partir daqui, critério sem teste é falha.

Se mudar no IACASE um critério de um caso de uso `Implementada`, se um critério sair ou se uma regra que ele cita ganhar outro enunciado, o
`npm run specs` o devolve para `Especificada` e diz quais testes conferir. Se mudar só um fluxo, uma condição ou a regra citada, ele
continua `Implementada`, e o comando avisa para você conferir o código.

## O mesmo número em todo lugar

`[3.2]` é o critério 2 do UC03: no IACASE, na spec, no plano, na tarefa e no nome do teste.

```text
IACASE        UC03 Incluir Devolução, critério [3.2], do fluxo alternativo 2a
spec.md     - **[3.2]** **Dado** um exemplar com 3 dias de atraso, **quando** ele é devolvido, **então** nasce uma multa de R$ 3,00 …
plan.md     | `[3.2]` | `200`, com a multa | …
teste       describe("spec 002 · incluir-devolucao (UC03)", …)
              test("[3.2] três dias de atraso geram multa de R$ 3,00", …)
```

É por ele que o `npm run criterios` sabe o que falta.
