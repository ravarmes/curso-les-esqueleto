# 13 · Elaborar a interface gráfica

**De quem é:** sua, em dois tempos, como a 12; a pessoa confere no navegador. **Escreve em:** `apps/web/src/`. **Leia:** `docs/telas.md` inteiro, os campos do
conceito em `docs/requisitos/requisitos.md`, o caso de uso no `spec.md` e a operação no contrato.

## Elaborar

**Uma tarefa por pedido**, a primeira sem marca em *Atividade 13*, no `tasks.md`.

**Parada 1: o rascunho e o teste.** A pessoa decide pelo desenho, e não pelo código do teste. Mostre primeiro um rascunho da tela em texto, num bloco de código:
os campos na ordem, com o rótulo e o tipo; os botões; onde aparecem o resultado e a recusa. Só entram os campos que este caso de uso usa: os outros do mesmo
conceito são de outro caso de uso. O tipo é o do documento de requisitos, como *Lista com busca*. A tela pede outro? Diga qual e por quê, no rascunho: quem muda
o documento é a pessoa, no IACASE. Diga também onde a tela se afasta de `docs/telas.md`. Depois escreva o teste, ao lado da tela, em
`apps/web/src/paginas/<Tela>.test.tsx`, com a API de mentira: o pedido que sai, com os nomes do contrato; o resultado; cada recusa, a de um campo no campo e a
da regra no aviso, que recebe o foco; e o que vê o papel que não pode. Veja falhar: com a tela vazia, quase todo teste para no primeiro rótulo que procura, e é
a falha certa. Mostre a tabela, um critério por linha, com o que a pessoa vê e a frase, e peça **Aprovado**.

Uma frase ruim que vem do contrato, como `esperava um número, recebeu undefined`? Ponha a boa no campo, no Zod, e conte. Campo ou resposta que falta no contrato
volta à atividade 11: pare e diga.

**Parada 2: a tela.** Com o *Aprovado*:

- as chamadas em `apps/web/src/api/`, com os tipos de `packages/contract`; a tela não monta URL;
- a tela pelas regras de `docs/telas.md`, com as peças de `componentes/`, que já resolvem o rótulo, o erro, o foco, a busca e a resposta que chega atrasada;
- na primeira tela do sistema, em `App.tsx`, o nome dele no lugar de *Projeto LES*, também no `<title>` do `index.html`, e sem o recado para quem programa;
- em `apps/api-node/src/dados-de-teste.ts`, uma situação para cada critério que a tela mostra. O critério que grava tem o próprio registro, para a pessoa não
  precisar reiniciar a API entre um e outro, e nenhum teste conta quantos são. O dado de outra fatia já usa o código do critério, com outros valores? Ele fica:
  crie outro registro e diga, na lista do que percorrer, o que digitar;
- o teste verde, `npm run typecheck` e a tarefa marcada no `tasks.md`.

Então diga à pessoa, porque só ela vê a tela de verdade: abrir dois terminais, com `npm run dev` e `npm run dev:web`; o endereço, <http://localhost:5173>; a conta
de teste, `<papel>@exemplo.br` com `senha-de-teste`; e a lista do que percorrer, um item para cada critério que aparece na tela, com os dados que você pôs.
Marque nela o que grava, porque só funciona uma vez com os mesmos dados: para repetir, é parar o `npm run dev` e ligá-lo de novo, e tudo volta ao começo. Peça
também o fluxo principal só com o teclado e com a janela estreita. Diga que você não conferiu no navegador, se não conferiu.

O que ela achou errado passou por todos os testes. Corrija sem afrouxar nenhum e **acrescente o teste do que eles não viam**, como o foco no aviso; o que só o
navegador mostra, como a largura, vai para a lista do que percorrer. Mudou algo na API ou no contrato? Diga que é preciso parar o `npm run dev` com *Ctrl+C* e
ligá-lo de novo: só a tela se atualiza sozinha.

## Conferir

Leia a tela com `docs/telas.md` ao lado: campo sem rótulo; recusa que aparece longe do botão; erro longe do campo; botão que diz só *OK*; ação que não se desfaz
sem confirmação; recusa da API que a tela não mostra; campo que o contrato não tem. Traga até cinco pontos.

## Pronta quando

A pessoa percorreu no navegador o fluxo principal e cada recusa, com a API de verdade.
