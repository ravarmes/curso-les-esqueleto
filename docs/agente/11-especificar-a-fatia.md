# 11 · Especificar a fatia

**De quem é:** sua, e a pessoa responde e confere. A fatia é **um caso de uso**. **Escreve em:** `contracts/openapi/`, `packages/contract/src/` e
`specs/NNN-<contexto>/`. **Leia:** o caso de uso no `spec.md`, `docs/requisitos/requisitos.md`, `docs/dominio.md`, `docs/analise/classes.md`,
`docs/analise/banco.md`, as ADRs, `docs/nucleo.md`, `docs/telas.md` e, se já há código, o do módulo.

## Elaborar

**A branch.** Está na `main`, sem nada fora de um commit? Rode `git pull`, se há remoto, e `git switch -c uc01-emprestar-exemplar`, com o número e o nome do
caso de uso. Está na branch de outra fatia? Pare e diga: ela termina antes, na atividade 14.

**Parada 1: as perguntas.** Não escreva nada ainda. Procure o que falta no caso de uso, nesta ordem:

- pergunta ao cliente sem resposta que toca nesta fatia: está em `systemDescription.questions`, no projeto do IACASE;
- passo que pode falhar sem fluxo alternativo, ou fluxo sem critério;
- critério sem valor concreto, ou cujo resultado ninguém veria;
- consulta que pode vir vazia: o que a pessoa ainda precisa saber? "Não deve nada" engana quem está com um livro atrasado;
- regra com limite conferida de um lado só; duas regras que se contradizem; regra que falta na lista;
- requisito não funcional sem medida, ou que este caso de uso contraria;
- o que a fatia de outro caso de uso deixou anotado para esta, em *Fica para outro caso de uso*, no `plan.md`;
- mudança de estado que `docs/dominio.md` não tem; dado que nenhuma classe guarda;
- quem não pode fazer isto, e o que o sistema responde;
- palavra fora do glossário; código HTTP, rota ou tabela no texto.

No máximo sete, da mais importante para a menos, só o que os documentos não respondem. Separe-as em dois grupos, com a numeração corrida:

- **Para o cliente**: o que só quem trabalha lá sabe, como uma regra, um prazo ou o que se faz num caso raro;
- **Para vocês**: o que a equipe decide.

Em cada uma: o critério ou o passo, a pergunta, a resposta que você sugere e quantos critérios ela acrescenta, porque é assim que a fatia cresce sem ninguém
ver. Na do cliente, sugira a mais simples de construir, que quase sempre é recusar com uma frase clara e, na consulta, mostrar o que há: o caso raro que ninguém
confirmou não vira estado, tela nem aviso. O campo obrigatório também é uma escolha da equipe, e não prova o que o cliente quer. Não há pergunta? Diga isso e
siga direto.

**Parada 2: tudo o que a fatia precisa antes do código.** Com as respostas:

1. **O caso de uso.** O que muda o que a pessoa percebe vai para ele, e o que só muda a construção vai para o plano. Leve ao projeto do IACASE a resposta que
   mudou o caso de uso, uma regra ou uma classe, e só isso. A do cliente que ficou sem resposta entra em `systemDescription.questions`, com o que você supôs. O
   caso em que o plano diria "o caso de uso não fala disso" também é pergunta ao cliente, e não uma nota. No critério novo, use os dados que já estão em
   `apps/api-node/src/dados-de-teste.ts`, para que ele se confira na tela como está escrito.
   Campo, requisito, estado e contexto são da pessoa: mudou um? Diga qual, o que pôr nele e em que tela do IACASE. Um campo tem, lá, nome, tipo,
   obrigatório, somente leitura e opções. Depois, rode `npm run case` e `npm run specs`.
2. **As rotas da API.** Uma operação para o caso de uso, com o `operationId` no nome dele, no mesmo singular, e as consultas que a tela usa e ainda não existem,
   em páginas. A do campo *Lista com busca* devolve tudo, e quem filtra é a tela; pode passar de mil itens, como os alunos? Ponha nela o termo da busca,
   comparado com o `containsText` do núcleo: "fabio" acha "Fábio". A consulta costuma ser de outro caso de uso: faça só o que esta tela lê, e ele a completa
   depois. Siga o exemplo comentado de `contracts/openapi/paths/<modulo>.yaml`. Uma operação nova mexe em: `paths/<modulo>.yaml`; a lista `paths:` de
   `openapi.yaml`; `components/schemas.yaml`; `components/problems.yaml` com `packages/contract/src/problemas.ts`, a cada erro novo; e os mesmos campos em Zod,
   em `packages/contract/src/<modulo>.ts`. A regra que recusou é `409`; o que não existe, `404`; o sistema de fora que não respondeu, `503`. A consulta sem
   resultado é sucesso, com a lista vazia. O cabeçalho `Location` do `201` só entra se a rota que lê o registro existe. O aviso a outro módulo é um esquema Zod,
   no arquivo de quem o publica. A mensagem de cada campo é a que a pessoa lê na tela, e nunca a do Zod: `z.string("escolha a peça").uuid("escolha a peça")`,
   `z.number("informe a quantidade em número inteiro, como 2")`. A do valor que não vale diz o que vale: "o ano vai de 1900 a 2027", e não "confira o ano".
3. **O plano**, em `plan.md`, na seção do caso de uso, por [`modelos/plan.md`](modelos/plan.md):
   - cada `RN-nn`, **e cada recusa que não tem número**, como "a cópia está emprestada", mora numa classe do `classes.md`, com o método. A que um objeto não
     confere sozinho, como o código que não se repete, mora na fatia e numa restrição da tabela. Precisa de classe ou atributo que não existe e de que ninguém
     falou? Pergunte antes de criar. Método novo fica só no código;
   - o que a fatia pergunta a outro módulo, pela fachada, no `prepare`, que só lê e não grava, e o que avisa, por evento, no `afterCommit`. O outro módulo ainda
     não tem código? O plano leva o mínimo dele: a fachada e os dados de teste;
   - o sistema de fora que a equipe não alcança: a porta e uma versão de mentira, que no ar só responde se uma variável de ambiente a ligar;
   - a tela, por `docs/telas.md`: o tipo, quem a vê e os campos;
   - uma linha por critério: o que a API responde, o nível mais baixo que o prova e um valor de cada lado de cada limite.
4. **As tarefas**, em `tasks.md`, na seção do caso de uso, por [`modelos/tasks.md`](modelos/tasks.md), com os três títulos dele: Atividade 12, 13 e 14. O teste
   vem antes do código em toda tarefa. Cada uma cita os critérios que fecha, e todo critério aparece em alguma. O que o plano promete conferir, como um teste no
   banco ou a medida de um requisito não funcional, também cabe em uma tarefa: o que não está em nenhuma ninguém faz. Há dois tipos, e o tipo vem escrito nela:
   - **Regra**: a pessoa lê e aprova o teste antes do código. São as que decidem o que é certo: as regras no domínio e a operação, com os aceitos e as recusas
     juntos, porque nascem do mesmo código. O critério que cita uma `RN-nn` é de regra, mesmo que só o banco o prove;
   - **Apoio**: teste e código numa vez só, porque não há o que decidir. São o repositório no banco, o tamanho de campo e de página, o outro módulo, o adaptador
     do sistema de fora, o caminho pela API e a consulta que só alimenta a tela.

   Uma tarefa por assunto: banco, rotina e API são três. Quatro a seis na atividade 12 bastam para quase todo caso de uso, e duas ou três são de regra. O número
   continua o do arquivo.
5. **Confira e rode.** As recusas do plano são as mesmas da rota? Nenhum comando compara as duas. Depois, `npm run contract:lint`, `npm run typecheck`,
   `npm test -- contrato`, `npm run criterios` e `npm run atividade -- 11 UCnn`.

O `plan.md` já existe? As decisões dele ficam, e a seção nova entra no fim. Não escreva código da fatia, nem migration, salvo a coluna que faltou. Dependência
nova é decisão de arquitetura: pergunte.

Na resposta, junto do resto, uma tabela com cada recusa do caso de uso, a classe que recusa e **a frase que a pessoa vai ler na tela**, e não só o código: é por
ela que se começa a conferir. "Conflito de versão" não é frase de quem usa o sistema. Diga também quantos critérios
a fatia ganhou e que consultas de outros casos de uso ela traz: é trabalho que o cronograma não previa.

## Conferir

Leia o `plan.md` com o caso de uso ao lado: critério sem linha; `RN-nn` ou recusa sem lugar no domínio; passo que `docs/nucleo.md` não deixa fazer; recusa sem
resposta no contrato, ou resposta que o caso de uso não tem; nome fora do glossário; decisão que contraria uma ADR; campo diferente no YAML e no Zod; tarefa que
faz coisas demais. Traga até cinco pontos.

## Pronta quando

Quem não participou da conversa escreve os testes só com o `spec.md`, o `plan.md`, o contrato e as ADRs.
