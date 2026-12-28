# Especificações (atividades 04 e 08)

Uma pasta por **contexto delimitado**, como "Circulação", numerada em sequência: `specs/NNN-<contexto>/`. Dentro dela:

| Arquivo | O que diz | Quem escreve |
|---|---|---|
| `spec.md` | o que o sistema faz: os casos de uso do contexto, com os critérios de aceite | você, no VargasCode CASE; o `npm run specs` só copia para cá |
| `plan.md` | como será construído: contratos, fronteiras, o que a API responde e onde cada critério é testado | o agente rascunha, você aprova |
| `tasks.md` | em que ordem | o agente rascunha, você aprova |

## Mudou alguma coisa?

- **Mudou o que a pessoa percebe** ao usar o sistema: uma regra, uma mensagem, uma recusa. Mude o caso de uso no CASE, salve o Backup
  JSON em `docs/case/` e rode `npm run specs`.
- **Mudou só a construção**: uma rota, uma tabela, uma classe. Mude o `plan.md`, e o contrato, se for o caso.

O `spec.md` não se edita à mão: o `npm run verificar` recusa a spec que não é igual ao CASE. A exceção é a linha **Situação**:

- `Especificada`: aprovado, ainda sem código. Critério sem teste é só informação.
- `Implementada`: todo critério tem teste. A partir daqui, critério sem teste é falha.

Se um critério de um caso de uso `Implementada` mudar no CASE, o `npm run specs` o devolve para `Especificada` e diz quais testes conferir.

## O mesmo número em todo lugar

`[3.2]` é o critério 2 do UC03: no CASE, na spec, no plano, na tarefa e no nome do teste.

```text
CASE        UC03 Emprestar exemplar, critério [3.2], do fluxo alternativo 4a
spec.md     - **[3.2]** **Dado** um aluno com 3 empréstimos, **quando** a bibliotecária registra o 4º, **então** o sistema recusa …
plan.md     | `[3.2]` | `409 /problems/limite-de-emprestimos` | …
teste       describe("spec 002 · emprestar-exemplar (UC03)", …)
              test("[3.2] o 4º empréstimo é recusado e nada muda", …)
```

É por ele que o `npm run criterios` sabe o que falta.
