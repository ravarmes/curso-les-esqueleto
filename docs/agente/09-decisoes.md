# 09 · Registrar as decisões de arquitetura

**De quem é:** sua, a lista e o texto; da pessoa, cada escolha. **Escreve em:** `docs/adr/`. **Leia:** `docs/requisitos/requisitos.md`, `docs/dominio.md`,
`docs/analise/classes.md`, `docs/nucleo.md` e as ADRs que já existem.

## Elaborar

**Parada 1: a lista.** Não escreva arquivo nenhum. Liste no máximo oito decisões, da mais difícil de desfazer para a mais fácil. Em cada uma: a regra, o
requisito não funcional ou a ligação do mapa que a motiva; duas opções, **a** e **b**, e o que se perde em cada uma; e a que você sugere. Entra a decisão que
responde sim a uma destas perguntas: é difícil de desfazer? atravessa mais de um contexto? um colega poderia reabri-la sem saber o motivo? Procure:

- o requisito não funcional que vale para o sistema todo;
- cada ligação do mapa de contexto: um módulo pergunta ao outro, pela fachada, ou o avisa, por evento? E o aviso que se perder, como alguém percebe, e que caso
  de uso conserta?
- o sistema de fora: a porta, o tempo máximo de espera, a recusa e o que acontece no ar enquanto ele não existe;
- o número que o cliente muda de tempos em tempos: tabela ou código?
- o caso de uso que muda dois agregados de uma vez;
- as convenções da API, que já estão na descrição de `contracts/openapi/openapi.yaml`: uma ADR só, curta, que registra o motivo e aponta para lá.

O que as ADRs 0001 a 0004 já decidiram não se decide de novo. Duas perguntas com a mesma resposta são uma decisão só: junte-as. O termo técnico, como evento,
transação ou *outbox*, leva uma frase que o explica na primeira vez, e o resto está em `docs/nucleo.md`.

Termine com uma tabela: cada ligação do mapa e o número da decisão que cuida dela. Uma ficou sem? Diga qual. Peça a resposta assim: **1a, 2b porque…, 3 não entra**.
O motivo pode ser do cliente ou da equipe, como *é o que sabemos manter*. O que ela disse contraria `docs/requisitos/descricao.md`? Mostre a frase antes de escrever.

**Parada 2: as ADRs.** Com a escolha, escreva uma por decisão, com o próximo número, por `docs/adr/modelo.md`, e ponha cada uma no índice, em
`docs/adr/README.md`. Uma página. O contexto cita a regra ou a ligação; a decisão é uma frase afirmativa; as consequências trazem pelo menos uma negativa; e as
opções deixadas de lado entram em *Opções consideradas*. O motivo é o que a pessoa disse, e não um que serviria para qualquer sistema. Status `Proposta`.

A decisão mudou o modelo, como um atributo a mais ou outra ligação no mapa? Diga o que ela muda no IACASE. Nasceu um requisito? Ele precisa de uma tarefa, na 06, e de
um caso de uso, na 07: o `npm run atividade` passa a cobrar os dois.

**Quando ela aprovar**, troque o status para `Aceita`, com ou sem commit.

## Conferir

Procure, nesta ordem: ligação do mapa sem decisão; requisito não funcional do sistema todo que nenhuma ADR nem o esqueleto atende; ADR sem consequência
negativa; decisão que contraria outra ou o `docs/dominio.md`; motivo genérico. Traga até cinco pontos.

## Pronta quando

Cada decisão que passou nas três perguntas tem a sua ADR `Aceita`, a pessoa respondeu a cada ponto da conferência e explica cada uma, também as quatro primeiras, sem ler.
