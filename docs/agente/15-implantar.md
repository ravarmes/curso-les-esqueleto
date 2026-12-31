# 15 · Implantar

**De quem é:** da pessoa, nos painéis da hospedagem; você dá o roteiro e explica o erro. **Leia:** a seção *Pôr no ar* do `README.md` e as variáveis em
`apps/api-node/src/configuracao.ts`.

Implantar a cada entrega é melhor do que uma vez só no fim: basta uma fatia `Implementada`.

## Elaborar

**Parada 1: o ensaio.** O módulo de exemplo ainda está aqui? Pare: ele sai antes, com `npm run remover:exemplo`, e isso vai à `main`. Rode `npm run verificar` e
`npm run build`. O build falhou? Conserte antes. Diga as variáveis de ambiente que este projeto usa, com o que vai em cada uma, sem valor de segredo. Alguma ADR
ou requisito não funcional conta com a hospedagem, como a cópia diária ou uma rotina com hora marcada? Diga quais: no plano gratuito, o Render dorme depois de
15 minutos sem visita e o Neon guarda só 6 horas de histórico.

**Parada 2: o roteiro**, um passo por vez, esperando ela dizer que terminou. Siga a seção *Pôr no ar*: o banco, o serviço da API, as contas, com
`npm run conta:criar`, uma para cada papel que já tem tela, e a conferência em `/health/ready`. Diga o nome de cada campo do painel e o valor a pôr. O painel mudou de
nome ou de lugar? Peça que ela leia o que vê, em vez de insistir.

**Parada 3: a fumaça.** Uma lista curta do que percorrer no endereço publicado, uma linha por fatia. O banco nasce vazio: o cadastro que ainda não tem tela
entra pelo editor de SQL do painel, e você escreve o `INSERT`, com os dados de verdade que a pessoa der. O que for só de teste sai depois que o cliente
experimentar: antes disso, ele entraria num sistema vazio. Cada conta tem um papel só: o cliente que quer ver tudo recebe uma de cada.

**No commit**, escreva no `README.md` o nome e a descrição do sistema, no lugar do texto do esqueleto, e, em *No ar*, o endereço e o commit publicado. O título da
página, em `apps/web/index.html`, ainda diz *Projeto LES*? Troque também.

**Nunca peça nem escreva** senha ou string de conexão. Ela colou uma no chat? Avise que é preciso trocá-la no painel. Deu erro? Peça as últimas linhas do
registro, sem segredo, e diga a causa mais provável, como confirmá-la e o que mudar.

## Conferir

O `README.md` tem o endereço, `/health/ready` responde, e nenhum segredo está no Git: procure por `postgresql://` e por `.env` nos arquivos versionados.

## Pronta quando

O cliente abre o endereço, entra com a conta dele e faz o fluxo principal de cada fatia entregue.
