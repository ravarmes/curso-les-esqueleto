# 10 · Elaborar o modelo do banco

**De quem é:** sua, e a pessoa confere no IACASE, em *Modelo do Banco*. **Escreve em:** `contracts/db/migrations/`, os módulos e os papéis. **Leia:**
`docs/analise/classes.md`, `docs/dominio.md`, `docs/requisitos/requisitos.md`, as ADRs e `contracts/db/README.md`.

Esta atividade se faz **uma vez só**, para todos os contextos. As rotas da API não são daqui: cada fatia escreve as suas, na atividade 11.

## Elaborar

1. **Um módulo por contexto:** `npm run novo:modulo -- circulacao acervo avisos`, com todos os nomes de uma vez. Eles são os da tabela *Módulos* do
   `AGENTS.md`. O comando cria a pasta, a migration com o schema e a role e o arquivo de rotas, e leva um minuto.
2. **Os papéis:** um para cada ator que entra no sistema, nos dois lugares que `packages/contract/src/papeis.ts` indica. Tire os do exemplo que o sistema não
   tem. O papel que cataloga e administra fica em primeiro.
3. **As tabelas**, na migration de cada módulo:
   - Raiz de agregado vira tabela. Entidade interna vira tabela filha, no mesmo schema.
   - Objeto de valor vira coluna, ou colunas. Uma lista deles vira tabela filha, com o `id` da raiz e um número de ordem como chave.
   - Herança vira uma tabela só, com a coluna `tipo` e um `CHECK` para a coluna que só uma subclasse usa.
   - Linha, cheia ou tracejada, entre duas classes que viraram tabela vira **chave estrangeira**, com `REFERENCES`. Do lado que é no máximo um, a coluna
     leva também `UNIQUE`.
   - O `id` de **outro contexto** vira uma coluna comum, `uuid`, **sem** `REFERENCES`. O nome diz de quem é: `obra_id`.
   - Regra que o banco consegue garantir vira `CHECK`, `UNIQUE` ou índice, **com nome**: o número e a regra, como em
     `CONSTRAINT rn04_devolve_depois_de_emprestar CHECK (…)`. É por esse nome que a pessoa a reconhece no IACASE. "No máximo um que ainda vale" é um índice único com `WHERE`.
   - Dinheiro é inteiro, em centavos. O dia é `date`; quando a hora decide, `timestamptz`.
   - A tabela que duas pessoas podem mudar ao mesmo tempo tem a coluna `versao integer NOT NULL DEFAULT 1`.
   - Cada tabela leva o seu `GRANT SELECT, INSERT`, com `UPDATE` só onde um caso de uso muda a linha, inclusive o *Excluir*, que tira de uso e guarda quem e por quê, e `DELETE` só onde um a
     apaga de verdade.
   - O dado que precisa existir no primeiro dia entra com um `INSERT` na mesma migration.
4. **Rode** `npm test -- migrations contrato`, `npm run banco` e `npm run typecheck`. O `npm run banco` escreve `docs/analise/banco.md` e leva as tabelas ao
   projeto do IACASE. Corrija os avisos dele: `id` do mesmo contexto sem chave estrangeira e chave estrangeira que sai do schema. O atributo sem coluna é uma pergunta:
   falta criar, ou a coluna tem outro nome de propósito?

Na resposta, junto do resto: as regras que só o código garante. Explique em uma frase cada palavra que ela ainda não viu, como `versao`, *outbox* ou índice com `WHERE`. Peça
que ela olhe, no IACASE, em *Modelo do Banco*, um contexto de cada vez, pela lista *Mostrar*, e depois as duas listas do fim: **O que cada tabela garante** e **O banco bate com o
diagrama de classes?** Não anuncie diferença que essa lista não mostra.

O sistema já foi ao ar? Migration aplicada não muda: a mudança vai numa migration nova.

## Conferir

Rode `npm run banco` e compare `docs/analise/banco.md` com `docs/analise/classes.md`: linha sem chave estrangeira; `id` de outro contexto com `REFERENCES`; coluna
que aceita nulo sem motivo; regra que um `CHECK` ou `UNIQUE` garantiria e está solta; atributo sem coluna; tabela que precisava nascer com linhas e está vazia; `UPDATE`
numa tabela que ninguém muda. Traga até cinco pontos, com a tabela e a coluna.

## Pronta quando

Cada contexto tem o seu módulo e as suas tabelas; no IACASE, nada está em *Não bate*, e a pessoa explica cada *Confira*, por que uma coluna é chave estrangeira e outra
não, e respondeu a cada ponto da conferência.
