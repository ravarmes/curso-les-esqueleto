# Análise (atividades 06 a 08 e 10)

O `classes.md` sai do `npm run specs`, e o `banco.md`, do `npm run banco`. Os outros são opcionais: exporte-os do VargasCode IACASE quando for entregar ou apresentar. Troque
`<SIGLA>` pela sigla do seu projeto.

| Atividade | Arquivo | Quem lê |
|---|---|---|
| 06 · Cronograma | `<SIGLA>-Cronograma.pdf` | as pessoas |
| 07 · Casos de uso | `<SIGLA>-DescricaoDosCasosDeUso.pdf` e `<SIGLA>-DiagramaDeCasosDeUso.png` | as pessoas |
| 08 · Classes | `<SIGLA>-DiagramaDeClasses.png` | as pessoas |
| 08 · Classes | `classes.md` | as pessoas e o agente de IA |
| 10 · Modelo do banco | `banco.md` | as pessoas e o agente de IA |

O `classes.md` traz, por contexto, as classes com a categoria e o agregado, o diagrama e os identificadores de outros agregados e de outros
contextos. Não o edite: mude o Diagrama de Classes no IACASE e rode o comando.

O `banco.md` traz um diagrama por schema, com as chaves primárias e as estrangeiras. Também não se edita: mude o banco numa migration e rode
`npm run banco`, que leva as mesmas tabelas ao IACASE, em *Modelo do Banco*.

## Como uma classe se liga a outra

| A outra classe está | No diagrama de classes | No banco |
|---|---|---|
| no mesmo agregado | seta cheia, da raiz para a parte, sem atributo de `id` | chave estrangeira |
| em outro agregado do mesmo contexto | atributo `<outra>Id` e seta tracejada até a raiz dele | chave estrangeira |
| em outro contexto | só o atributo `<outra>Id`, sem linha | coluna comum, sem chave estrangeira |

É o padrão do guia *.NET Microservices: Architecture for Containerized .NET Applications*, da Microsoft (Figura 7-9). O modelo conceitual fica
fora da tabela: nele há só linhas e multiplicidades, sem `id` e sem seta.
