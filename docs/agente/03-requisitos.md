# 03 · Levantar os requisitos

**De quem é:** da pessoa, no IACASE, em *Documento de Requisitos*. **Leia:** `docs/requisitos/descricao.md` e `docs/requisitos/requisitos.md`.

## Elaborar

Quem cria os requisitos é o botão **Gerar Requisitos por Conceitos**: *Inserir*, *Alterar*, *Excluir* e *Visualizar*, para cada conceito, seja cadastro ou processo. O que faz
diferença é o que a pessoa faz com eles. Diga, com exemplos do sistema dela:

1. desmarcar a operação que o negócio não tem, antes de criar. *Visualizar* é uma só: a mesma tela lista, filtra e abre um registro;
2. nos processos, acrescentar o que só o negócio dela faz: *Renovar*, *Quitar*. *Excluir* é para o lançamento feito por engano, e tira de uso sem apagar do
   banco; se o registro precisa continuar à vista como cancelado, falta o requisito *Cancelar*. Os nomes gerados ficam como estão. A palavra que se usa no balcão, como
   *emprestar*, entra na *Linguagem Ubíqua*, na atividade 05;
3. acrescentar os relatórios que o cliente pediu;
4. dizer quem usa cada requisito e, no **Dicionário de Campos**, os campos de cada conceito. São eles que viram a tela, os atributos e as colunas.

Termine com: **Confira a atividade 03**.

## Conferir

Procure, nesta ordem: operação que o negócio não tem; a mesma ação com dois verbos (*Excluir* aqui, *Remover* ali); processo que ninguém encerra nem
desfaz; coisa pedida na descrição sem requisito; requisito sem ator; campo que é calculado, e não digitado; campo que repete o de outro conceito em vez de apontar para ele; relatório sem filtro.
Traga até cinco pontos, com o número do requisito e uma pergunta em cada um. Não escreva a solução. *Inserir Empréstimo* não é um ponto: é o nome padrão. A falta de um *Listar* também não: é o *Visualizar*.

## Pronta quando

Cada conceito tem os seus requisitos e os seus campos, e cada requisito tem ator e finalidade.
