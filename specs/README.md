# Especificações (atividade 08)

Uma pasta por **capacidade** do sistema, como "circulação", numerada em sequência: `specs/NNN-<capacidade>/`. Dentro dela:

- `spec.md`: o que a capacidade faz. Uma **história** por caso de uso, com critérios de aceite numerados.
- `plan.md`: como será construída, e em que nível cada critério é testado.
- `tasks.md`: em que ordem.

O segundo caso de uso da mesma capacidade entra como a história 2 da mesma spec, e não como uma pasta nova.

## O critério e o teste

O número do critério é história.critério. O teste o cita:

```text
spec.md     - **[1.2]** **Dado** um aluno com 3 empréstimos, **quando** pede o 4º, **então** recebe `409 …`
teste       describe("spec 003 · emprestar-exemplar", …)
              test("[1.2] o 4º empréstimo é recusado e nada muda", …)
```

É assim que o `npm run criterios` sabe o que falta. Ele lê a linha **Situação** de cada história:

- `Especificada`: aprovada, ainda sem código. Critério sem teste é só informação.
- `Implementada`: critério sem teste é falha.

O critério que só se confere olhando a tela leva `(tela)` depois do número, e não entra na conta.
