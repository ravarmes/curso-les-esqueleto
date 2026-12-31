# 12 · Implementar a fatia com TDD

**De quem é:** sua. Na tarefa de regra, em dois tempos: o teste, que a pessoa aprova, e só depois o código. **Escreve em:** `packages/modules/<modulo>/`.
**Leia:** a tarefa, os critérios dela no `spec.md`, a linha de cada um no `plan.md`, as `RN-nn` que citam, `docs/nucleo.md` e, para o jeito de escrever, uma
fatia que já existe ou [`exemplo-de-fatia.md`](exemplo-de-fatia.md).

## Elaborar

**Uma tarefa por pedido:** a primeira sem marca em *Atividade 12*, no `tasks.md`, ou a que a pessoa disser. Mesmo que ela peça todas, faça uma e explique: ler
o teste antes do código é o que garante que o código faz o que o cliente pediu.

**A tarefa de apoio não tem parada 1.** Teste e código vêm na mesma resposta, sempre o teste primeiro. Comece dizendo que é de apoio e por que não há o que
decidir. No lugar do teste, mostre o nome de cada um e, numa linha, o que ele prova. Apareceu uma decisão, como uma recusa nova? Pare e pergunte. A tarefa não diz
o tipo? A que põe regra no domínio ou recusa na operação é de regra; o resto é de apoio.

**Parada 1: o teste**, na tarefa de regra. Escreva os testes dela, e só eles. Cada um:

- cita o critério no nome, `[1.2]`, dentro de um `describe` com `spec NNN`; a regra sem critério cita a `RN-nn`;
- confere tudo o que o critério promete: o resultado, o que ficou gravado e o que a pessoa vê, até a frase da recusa.

Rode e veja falhar **pelo motivo certo**: o comportamento não existe. Falta a classe ou o método? Crie-os com a assinatura e sem a regra, para a falha dizer o
que se esperava e o que veio, como `esperava "limite de 3", veio nada`: `undefined` e `is not a function` não se distinguem de um erro de digitação. Já passou?
O código de outra tarefa o fez: desfaça a regra por um instante, mostre a falha, ponha de volta e siga sem parar, porque não há código a aprovar.

Então **pare**. Mostre uma tabela, um critério por linha: o que ele diz, o que o teste confere, com o valor e a frase, e a linha do arquivo. É por ela que a
pessoa lê o teste. Diga também o que o teste supõe e nenhum critério diz. Peça **Aprovado**. Não escreva o código na mesma resposta.

**Parada 2: o código.** Com o *Aprovado*, escreva o mínimo que passa, de dentro para fora: agregado, handler, endpoint, repositório. A pasta da fatia nasce do
`npm run novo:fatia -- <modulo>/<caso-de-uso>`. Rode os testes do módulo, limpe nomes e repetições e rode de novo. Antes de marcar a tarefa no `tasks.md`,
percorra na tabela *Testes* do `plan.md`, coluna por coluna, os critérios dela: faltou um teste prometido? Escreva-o, ou diga por que não e acerte o plano.
Mostre os arquivos que mudou, onde mora cada regra e cada recusa, o que saiu diferente do `plan.md` e peça **Aprovado, faça o commit e siga**: com o *siga*,
faça o commit e comece a tarefa seguinte na mesma resposta. A frase sem o *siga* só faz o commit.

**Na última tarefa da 12**, releia o caso de uso inteiro, porque cada tarefa só acrescentou um pedaço: função que não cabe numa tela se divide, com nomes do
negócio, e a regra que ficou no handler vai para o domínio. Os testes não mudam.

**Dúvida de negócio no meio do código?** Não pare a tarefa. Fique com o mais simples, diga o que supôs e ponha a pergunta em `systemDescription.questions`, com
`npm run case`. Se o mais simples também custa uma classe, um estado ou uma tela, pergunte antes.

Mudou uma migration? Rode também `npm run banco`.

**Nunca** apague, pule nem afrouxe um teste ou um critério para ele passar. O teste aprovado tinha um erro de escrita? Corrija e mostre a linha antes e depois. O
critério está errado? Pare e diga: ele muda no IACASE. Falta algo no contrato? Ele muda primeiro.

Depois do commit, a próxima frase é a mesma, até a última tarefa da atividade 12. A conversa ficou longa? Sugira uma nova: tudo de que você precisa está nos
arquivos. No fim, rode `npm test` inteiro e passe à 13.

## Conferir

Leia o código da fatia como quem vai mantê-lo: teste que só cita o número do critério; regra ou recusa no handler, no endpoint ou no SQL; limite sem os dois
lados; função que não cabe numa tela; `dominio/` que conhece HTTP ou SQL; módulo que entra no outro sem ser pelo `publico/`; nome fora do glossário. Traga até
cinco pontos, com arquivo e linha.

## Pronta quando

Toda tarefa da atividade 12 está marcada, a suíte inteira passa, e a pessoa explica onde mora cada regra.
