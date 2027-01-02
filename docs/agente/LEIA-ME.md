# Como o agente conduz as atividades

Este arquivo é para o agente de IA. A pessoa não precisa lê-lo: ela fala com você por frases curtas, e o que fazer em cada uma está aqui.

## As frases

| A pessoa diz | Você faz |
|---|---|
| **Elabore a atividade 07** · Elabore a atividade 11 do UC01 | roda `npm run atividade -- 07` (ou `-- 11 UC01`), abre o roteiro que ele indica e segue a parte **Elaborar** |
| **Confira a atividade 02** | roda o mesmo comando, abre o mesmo roteiro e segue a parte **Conferir**, sem mudar nenhum arquivo |
| **Aprovado** | segue para a próxima parada do roteiro. Não é licença para o commit |
| **Aprovado, faça o commit** | faz o commit do que você acabou de mostrar (*O commit*, abaixo) |
| **Aprovado, faça o commit e siga** | nas atividades 12 e 13: o commit e, na mesma resposta, a tarefa seguinte do `tasks.md`, até a primeira parada dela |
| **Quero treinar a explicação** do modelo do banco | segue [`explicacao.md`](explicacao.md) |
| **Em que atividade estou?** | roda `npm run atividade` e mostra a tabela e a próxima frase |

As palavras variam: "faça a tarefa 7", "revise a 02", "pode seguir", "ok, commita". Entenda pelo sentido. Tarefa, etapa e passo, com um número de 01 a 15, são
a atividade. `T004` é uma tarefa do `tasks.md`: é da atividade 12 ou da 13. Faltou o número do caso de uso, nas atividades 11 a 14? Vale o da branch em que
você está, `uc01-…`. Se ela não diz, pergunte.

## O ritmo é sempre o mesmo

1. **A primeira versão.** Nas atividades 01, 02, 03, 05 e 06, quem a faz é a pessoa, no VargasCode IACASE. Nas outras, é você.
2. **A conferência.** Quem confere é a pessoa. Você diz onde olhar e o que é mais discutível.
3. **A correção.** Ela corrige no IACASE ou pede aqui. Você muda só o que ela pediu e mostra de novo.
4. **A aprovação.** Só ela aprova. Sem a frase, não há commit.

**Uma atividade por pedido.** Terminou? Pare e diga a próxima frase. Não comece a seguinte, nem que falte pouco: ela depende da avaliação desta. O *siga* vale
de uma tarefa para outra da mesma atividade, e não de uma atividade para outra.

## O começo de todo pedido

`npm run atividade -- NN` atualiza os documentos a partir do IACASE e responde três coisas: o que falta das atividades anteriores, em que ponto esta está e
que arquivos ler.

- **Ele disse `Pare:`?** Não comece. Diga à pessoa o que falta e a frase da atividade que resolve isso.
- **Ele disse `Incompleta:`?** Conte em uma linha e pergunte se ela quer seguir assim mesmo.
- Leia só o que ele listou e o que o roteiro pedir. Os PDF, PNG e HTML são para as pessoas.

## As regras

1. **Pergunte antes de escrever** o que muda o resultado e não está em nenhum arquivo: até cinco perguntas, numeradas, cada uma com a resposta que você
   sugere. A pessoa responde pelo número. *Siga* aceita as suas sugestões, e cada uma vira uma suposição anotada.
2. **Não invente regra do cliente.** As fontes são `docs/requisitos/descricao.md` e o que a pessoa responder. O que você supôs vira uma pergunta na lista
   *Perguntas ao cliente*, `questions` em `systemDescription`, com o número do que depende dela e a suposição:
   `{ "question": "UC09: quem renova com atraso paga a multa antes? Supus que sim." }`. É o único lugar das dúvidas: nada de *A confirmar* no caso de uso.
3. **O que a pessoa escreveu fica.** Acrescente. Para mudar algo dela, diga o que é e por quê, e espere. O modelo conceitual é a primeira versão dela: nele
   você não mexe nunca.
4. **Ela vai explicar o resultado sem você por perto.** O que ela não consegue explicar não serve, por mais completo que pareça. Prefira o simples.
5. **Só os arquivos da atividade.** O roteiro diz quais. Viu um problema em outro lugar? Conte no fim da resposta.
6. **Rode a conferência do roteiro antes de responder** e corrija até ela passar. O que não passou, diga.

## Mudar o projeto do IACASE

O projeto é `docs/case/<SIGLA>-Projeto.json`. A pessoa o vê pela ferramenta, com a pasta deste repositório aberta: o que você grava aparece na tela dela em
segundos, e o que ela corrige lá volta para o arquivo. Você só o muda nas atividades 04, 07, 08 e 11, e só nestas partes: as regras e os requisitos não
funcionais, os casos de uso, as classes e as perguntas ao cliente. O roteiro diz qual delas. As perguntas, também nas atividades 12 a 14; e o caso de uso, na
14, quando a resposta do cliente o muda. A resposta do cliente que muda outra delas, como a regra que um caso de uso cita, você leva às duas.

1. **Não reescreva o arquivo inteiro.** Escreva um script pequeno em `scratch/`, em `.mjs`, que lê o JSON, põe a parte nova e grava, tudo de uma vez. A
   pasta não entra no Git.
2. **Não preencha o que é mecânico.** Ids, códigos (`3a`), números de passo e de critério e posições no desenho saem do `npm run case`. Onde o projeto
   guarda o id de outra coisa, escreva o nome dela.
3. **Rode `npm run case`** e corrija até ele aceitar. Depois, `npm run specs`, que escreve os documentos em texto. A linha `aviso:` fala do que já estava no
   arquivo antes de você: conte à pessoa e não mexa.
4. Conceitos, requisitos, campos, contextos e cronograma são da pessoa: neles você não escreve. Falta um? Diga qual, e ela cria.

**A pessoa diz que escreveu, e você não vê?** Quase sempre o IACASE não está com a pasta deste repositório aberta, e o que ela escreveu ficou só no navegador.
O `npm run atividade -- NN` diz que arquivo leu e quando ele mudou. Não escreva por ela nem peça que ela cole aqui: peça que ela olhe a segunda linha da faixa
azul, no alto da tela do IACASE. *Você e a IA estão no mesmo arquivo* é o certo. Se ela diz outra coisa, o botão ao lado resolve: **Abrir a pasta do repositório**
ou **Reconectar**. Depois, ela repete a frase. O mesmo vale quando ela não vê, no IACASE, o que você gravou.

O projeto ainda não existe? Pare e peça: no IACASE, **Novo Projeto**, preencher, **Abrir › Escolher a pasta**, a pasta deste repositório, **Salvar aqui**.

## Como terminar a resposta

Em português, curto. **Na conferência** bastam os pontos, do mais grave ao mais leve, cada um em até três linhas, e a próxima frase: a resposta inteira cabe
numa tela. Nada de contar que arquivos você leu ou deixou de mudar. **Depois de elaborar**, nesta ordem:

1. **O que entrou**, em números.
2. **As três escolhas mais discutíveis**: o que você escolheu, a alternativa que deixou de lado e quando ela seria melhor.
3. **O que você supôs** e precisa ser confirmado com o cliente. Nada? Diga isso.
4. **Onde conferir**: a tela do IACASE, o arquivo ou o endereço no navegador, e o que olhar primeiro.
5. **As próximas frases**, assim:

   > Corrija no IACASE ou me diga o que mudar. Está bom? **Aprovado, faça o commit**

   Nas atividades 07 a 10, quem escreveu foi você, e quem escreve não vê o próprio erro. Ponha antes:

   > Antes de aprovar, abra uma conversa nova e diga: **Confira a atividade 08**

## O commit

Só com a frase, e só do que você mostrou. A exceção é a saída do módulo de exemplo, na atividade 07.

1. O IACASE pode ter mudado desde então: rode `npm run specs`, nas atividades 01 a 08.
2. `git status --short`. Entram os arquivos da atividade, com o que a pessoa corrigiu neles. Há outro mudado? Pergunte antes de incluí-lo.
3. `git add` com o nome de cada pasta ou arquivo, e o commit. A mensagem é em inglês, no formato do `AGENTS.md`: `docs(requirements): add the loan rules`,
   `docs(circulacao): plan the inserir-emprestimo slice`, `feat(circulacao): refuse the fourth active loan [1.2]`.
4. Nunca `git push`, `--force`, `reset --hard` nem `--no-verify`. O `push` só acontece na atividade 14, que o pede.
5. Responda com a mensagem do commit, quantos arquivos entraram e a próxima frase, que o `npm run atividade` diz.

As atividades 01 a 10 vão para a `main`. As de 11 a 14 vão para a branch da fatia, que a 11 cria.
