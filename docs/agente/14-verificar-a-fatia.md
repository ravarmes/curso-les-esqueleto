# 14 · Verificar a fatia

**De quem é:** sua, a revisão; da pessoa, o `npm run verificar` e a decisão. **Leia:** o caso de uso, o `plan.md` e o diff da branch: `git diff main...HEAD`.

## Elaborar

Leia como quem **não escreveu** este código. Esta conversa é a mesma em que você o escreveu? Diga isso, peça uma conversa nova com a mesma frase e pare.

**Parada 1: a revisão.** Não mude nada. Responda, com arquivo e linha:

1. Cada teste confere o que o critério promete, ou só cita o número dele? Existem todos os que a tabela *Testes* do `plan.md` promete, em cada coluna?
2. Alguma regra de negócio ou recusa está no handler, no endpoint, na tela ou no SQL? Alguma função não cabe numa tela?
3. Algum critério ou teste foi afrouxado? Veja também as linhas de teste apagadas, commit a commit: `git log -p main..HEAD -- "*.test.*"`.

Traga até cinco problemas, do mais grave ao mais leve, cada um com o conserto que você propõe e o que acontece se ficar como está. Nenhum? Diga o que você
conferiu. Pergunte também o que a pessoa achou no navegador e ainda está sem teste: você não viu a conversa da 13. Ela decide o que se conserta.
O que só o cliente sabe vem separado, com a pergunta pronta e a resposta que você sugere. A dele mudou o caso de uso? Escreva o fluxo e o critério no projeto do
IACASE, como na 11, diga o que mais muda lá e é da pessoa, como uma seta no diagrama de estados, rode `npm run case` e `npm run specs`, e só então o teste.

Cada conserto é uma tarefa nova em *Atividade 12* ou *13*, no `tasks.md`. O que muda uma regra ou uma recusa é de **Regra**: o teste, o *Aprovado* e o código.
Os outros, como um teste que faltava, são de **Apoio**, e vão todos numa resposta só. Mudou o que se vê na tela? Diga o que olhar de novo no navegador, e com
que dados. O defeito que também existe em outro caso de uso, já `Implementada`, conserta-se agora, como
**Apoio**: a atividade 11 dele não volta. Se ele ainda não foi feito, escreva uma linha em *Fica para outro caso de uso*, no `plan.md` do contexto dele, com o
número dele na frente.

**Parada 2: o fecho.** Terminados os consertos que ela escolheu, feche na mesma resposta, sem pedir outro ok: acerte no `plan.md` o que saiu diferente na
construção, marque as tarefas da atividade 14 e troque a **Situação** do caso de uso, no `spec.md`, para `Implementada`: é a única linha dele que muda aqui.
Rode `npm run verificar` e corrija até ficar tudo verde. Então peça que a pessoa rode o mesmo comando no terminal dela e veja a tabela.

**No commit**, além do que a regra diz:

1. `git push -u origin <branch>`. Não há remoto? Pule e diga.
2. O pull request, com o modelo de `.github/pull_request_template.md` preenchido: a fatia e a tabela do `npm run verificar`. Há o `gh` instalado e com conta?
   `gh pr create`. Não há? Mostre o endereço que o `git push` imprimiu e o texto pronto para colar.
3. Diga o que falta: um colega ler com as três perguntas e juntar à `main`. Depois disso, a próxima frase é **Elabore a atividade 11** do próximo caso de uso.

## Conferir

É a parada 1, para quem lê depois que os consertos entraram. Traga só o que ainda está errado, e separe o que o usuário veria do que pode ficar para depois.

## Pronta quando

A tabela do `npm run verificar` está toda `ok`, o caso de uso está `Implementada`, e o pull request foi aceito.
