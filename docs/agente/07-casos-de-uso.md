# 07 · Elaborar os casos de uso

**De quem é:** sua, e a pessoa confere. Ela também pode escrever à mão, no IACASE. **Escreve em:** `docs/case/`, só `useCases` e as
perguntas. **Leia:**
`docs/requisitos/requisitos.md` e `docs/dominio.md`.

## Elaborar

**Antes da primeira vez**, o módulo de exemplo sai: rode `npm run remover:exemplo`. Ele pede tudo num commit; se há mudança fora dele, peça o *Aprovado, faça
o commit* antes. O comando repete as verificações e leva um minuto. Faça para ele um commit à parte, `chore: remove the example module`, sem esperar a frase:
nada do sistema da pessoa muda. O jeito de escrever uma fatia continua em `docs/agente/exemplo-de-fatia.md`. O exemplo não pôde sair? Diga isso antes de escrever: ele
tem um contexto *Acervo*, e o `npm run specs` para se o sistema dela tiver um com o mesmo nome.

Escreva um caso de uso por requisito, com o mesmo nome dele, menos os que o cronograma marcou com *Fica para depois*. **No máximo quatro processos, ou oito cadastros e relatórios, por pedido, de um contexto
só**: a pessoa precisa ler tudo o que você escreveu, com a conta na mão.
O `npm run atividade -- 07` lista os que faltam, por contexto. Comece pelos processos com mais regras, depois os cadastros e os relatórios. O caso que ela já
escreveu fica como está, e os seus seguem o jeito dele. O que o botão do IACASE criou e ainda não tem critério, você completa.

- **Quem faz**: `primaryActor` é quem mais o faz, e `secondaryActor` traz **todos** os outros que também o fazem, separados por vírgula. Quem ficar de fora não terá
  permissão no sistema.
- **Fluxo principal**: uns quatro passos, alternando quem usa e o sistema. O último diz o que o sistema mostra.
- **Desvio** (`alternativeFlows`): cada recusa por regra de negócio tem o seu, e o outro caminho que também dá certo. Sem permissão, código que não existe
  e campo em branco não precisam de desvio.
- **Critério**: um para o fluxo principal, um para cada desvio e, na regra com limite, um de cada lado dele. `given` tem valores concretos ("um aluno com 3
  empréstimos ativos"). `then` é o que alguém percebe: nada de código HTTP, rota, tabela ou classe, e nada de "o aviso é pedido". Escreva *o aluno recebe o aviso*.
- `origin` diz o que o critério prova: `main`, o código do desvio (`2a`) ou `rule`.
- Todo limite, prazo e valor sai de uma `RN-nn` que existe. Faltou uma? Pare e diga qual: ela entra antes na lista de regras. A dúvida que
  sobrar vai para as perguntas ao cliente, com o código do caso de uso.
- `context` é um dos contextos da atividade 05. O caso de uso de um conceito fica no contexto dele.
- **O que vem de outro contexto.** Um passo confere ou avisa algo que é de outro contexto? Veja se a ligação do mapa, no `docs/dominio.md`, diz que isso passa. Não
  diz? Conte à pessoa: ela completa *O que passa*, na atividade 05.

```json
{
  "name": "Emprestar exemplar", "context": "Circulação", "summary": "Registrar a saída de um exemplar para o aluno.",
  "primaryActor": "Bibliotecária", "secondaryActor": "Aluno",
  "preConditions": ["O aluno tem matrícula ativa."], "postConditions": ["O exemplar está emprestado, com a data prevista."],
  "mainFlow": ["A bibliotecária informa o aluno e o exemplar.", "O sistema confere os empréstimos ativos do aluno (RN-02).", "O sistema registra o empréstimo e mostra a data prevista."],
  "alternativeFlows": [{ "refStepNumber": 2, "title": "Aluno com 3 empréstimos ativos", "steps": ["O sistema recusa e informa o limite (RN-02)."] }],
  "acceptanceCriteria": [
    { "origin": "main", "given": "um aluno com 2 empréstimos ativos", "when": "a bibliotecária empresta um exemplar disponível", "then": "o empréstimo é registrado, e a data prevista aparece", "rules": "RN-02" },
    { "origin": "2a", "given": "um aluno com 3 empréstimos ativos", "when": "a bibliotecária tenta emprestar outro exemplar", "then": "o empréstimo é recusado, e o limite aparece", "rules": "RN-02" }
  ]
}
```

Rode `npm run case` e `npm run specs`. No fim da resposta, diga quantos faltam. Se ainda faltam, a próxima frase, depois do commit, é a mesma: **Elabore a
atividade 07**.

## Conferir

Leia como quem vai testar. Procure, nesta ordem: recusa que uma regra pede e que não tem desvio; critério sem valor concreto, ou cujo resultado ninguém veria;
regra com limite conferida de um lado só; passo que confere algo de outro contexto sem que o mapa diga que isso passa; quem também faz o caso de uso e não está nos atores; resposta do cliente, em `docs/requisitos/descricao.md`, que contraria um critério; dado que a pessoa informa no fluxo e não está no dicionário de campos; código HTTP, rota ou tabela no texto; o que o
cliente disse que **pode**, e alguém acharia que não, sem critério. Traga até cinco pontos, com o número do critério.

## Pronta quando

O módulo de exemplo saiu, todo requisito desta entrega tem o seu caso de uso, e a pessoa leu cada critério, concorda com os números dele e respondeu a cada ponto da
conferência.
