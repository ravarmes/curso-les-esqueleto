# AGENTS.md

As regras deste repositório para qualquer agente de IA e para quem escreve o código. Leia antes de propor ou editar um
arquivo.

## Pedidos por atividade

O projeto se faz em 15 atividades, e a pessoa pede cada uma por uma frase curta. **Reconheceu uma destas? Leia `docs/agente/LEIA-ME.md` e siga-o antes de
qualquer outra coisa.** Ele diz o que fazer, onde parar e quando há commit.

| Frase | O que é |
|---|---|
| Elabore a atividade 07 · Elabore a atividade 11 do UC01 | escrever a primeira versão, com as paradas do roteiro |
| Confira a atividade 02 | apontar o que falta, sem mudar nada |
| Aprovado · Aprovado, faça o commit · … e siga | seguir para a próxima parada · fechar a atividade · nas 12 e 13, começar a tarefa seguinte |
| Quero treinar a explicação do modelo do banco | uma pergunta por vez, sem mudar nada |
| Em que atividade estou? | `npm run atividade` |

"Tarefa", "etapa" e "passo" com um número de 01 a 15 querem dizer a mesma coisa. O roteiro de cada atividade está em `docs/agente/NN-….md`. O pedido não é de uma
atividade? As regras abaixo valem do mesmo jeito.

## Visão do sistema

<!-- [specs:visao:inicio] Gerado pelo comando npm run specs, a partir de docs/case/exemplo-acervo.json. Não edite até a marca do fim: mude no VargasCode IACASE. -->

- **Sistema**: Acervo (exemplo do esqueleto)
- **Para que serve**: Guardar as obras da biblioteca, para que qualquer pessoa da universidade as consulte.
- **Cliente**: Biblioteca universitária
- **Quem usa**: O administrador cataloga as obras. O usuário as consulta.

<!-- [specs:visao:fim] -->

## Módulos

Um por contexto delimitado de `docs/dominio.md`.

<!-- [specs:modulos:inicio] Gerado pelo comando npm run specs, a partir de docs/case/exemplo-acervo.json. Não edite até a marca do fim: mude no VargasCode IACASE. -->

| Módulo | O que possui | Pergunta a (fachada) | Avisa (evento) |
|---|---|---|---|
| `acervo` (Acervo) | As obras, com título, autores, assunto e ISBN. | — | — |

<!-- [specs:modulos:fim] -->

## Glossário

<!-- [specs:glossario:inicio] Gerado pelo comando npm run specs, a partir de docs/case/exemplo-acervo.json. Não edite até a marca do fim: mude no VargasCode IACASE. -->

| Termo | Módulo | Nome no código | Não use |
|---|---|---|---|
| Obra | `acervo` | `Obra` | livro, volume |
| Catalogar | `acervo` | `inserirObra` | — |
| ISBN | `acervo` | `Isbn` | — |

<!-- [specs:glossario:fim] -->

## Stack

Node.js 22, TypeScript, Hono, Kysely, Zod, PostgreSQL (PGlite em memória na máquina de quem desenvolve), Vitest, React e Vite; nos
testes de tela, Testing Library e jsdom.
Dependência nova é decisão de arquitetura: pergunte antes e registre em `docs/adr/`.

## Onde ler antes de escrever código

1. `docs/requisitos/requisitos.md`: os requisitos `RFnn` com os campos de cada tela, as regras `RN-nn` e os requisitos não funcionais
   `RNFnn`. Os que valem para o sistema todo valem para toda fatia.
2. `docs/dominio.md`: os contextos, o que passa de um para outro, os nomes e os estados.
3. `docs/analise/classes.md`: as classes de cada contexto, com a categoria, o agregado, os atributos e os métodos.
4. `docs/adr/README.md`: as decisões que valem.
5. `contracts/openapi/` e `contracts/db/migrations/`: o contrato.
6. `specs/NNN-<contexto>/`: os casos de uso do contexto (`spec.md`), o plano e as tarefas.
7. `docs/nucleo.md`: o que o núcleo já faz.
8. `docs/telas.md`, antes de escrever ou mudar uma tela: de onde sai cada parte, as regras e o teste.

Os três primeiros dizem tudo o que você precisa do IACASE. Os PDF, PNG e HTML das mesmas pastas são para as pessoas, e o JSON de
`docs/case/` é a origem: só o abra para mudá-lo, nas atividades da regra 1, e para ler o cronograma, na 06.

## Regras

1. **O que o sistema faz está no VargasCode IACASE.** Do projeto em `docs/case/`, o `npm run specs` gera os `spec.md`, o `descricao.md` e o `requisitos.md` de
   `docs/requisitos/`, `docs/dominio.md`, `docs/analise/classes.md` e os trechos deste arquivo entre marcas `[specs:…]`. Não edite nenhum deles: só a linha
   **Situação** da spec muda aqui. Se falta algo ou algo está errado, pare e diga o que mudar no IACASE. O JSON você só muda nas atividades 04, 07, 08 e 11 (as
   perguntas ao cliente, também nas 12 a 14, e o caso de uso, na 14, quando a resposta do cliente o muda), nas partes que são suas; quais
   são, e o jeito, estão em `docs/agente/LEIA-ME.md`. Como construir fica no `plan.md`, e método novo em classe que já existe fica só no código.
2. **O contrato vem antes do código.** Rota, campo, erro (`/problems/...`) e tabela mudam primeiro em `contracts/`. Os
   esquemas Zod de `packages/contract` seguem o OpenAPI, e um teste compara os papéis e os códigos de erro.
3. **Migration aplicada não muda.** Depois da primeira implantação, toda mudança de schema é uma migration nova.
4. **O módulo é uma fronteira.** Um módulo importa de outro só o `publico/`. Para perguntar, use a fachada, no `prepare`, antes da
   transação. Para avisar, publique um evento no `afterCommit`, depois do `COMMIT`. Dois módulos não importam um ao outro: quem responde e
   também avisa declara a interface do aviso no próprio `publico/` (`docs/nucleo.md`). Cada módulo tem o próprio schema e a própria role.
   O `id` de outra tabela do mesmo schema é chave estrangeira; o de outro módulo é só uma coluna, sem `REFERENCES`.
5. **O domínio é puro.** `dominio/` não importa Hono, Kysely, `infraestrutura/` nem `fatias/`. A regra de negócio mora no agregado ou no
   objeto de valor, e não no endpoint nem no SQL.
6. **Uma fatia por caso de uso**, em `fatias/<caso-de-uso>/`. Fatia não importa fatia; o que duas usam vai para o domínio ou para
   `fatias/compartilhado.ts`.
7. **O teste vem antes.** Todo critério `[n.n]` da spec tem um teste que o cita, dentro de um `describe` que cita `spec NNN`. Escreva o
   teste, rode e veja falhar pelo motivo certo. Só então escreva o código. A tela também tem teste, mas com a API de mentira: ele não substitui
   o da fatia, que prova a regra.
8. **O critério não se enfraquece.** Não apague, não pule e não afrouxe um critério ou um teste para ele passar. Se o critério está
   errado, pare e diga. Quem muda o caso de uso é a pessoa, no IACASE.
9. **Não edite `packages/core`.** Papéis ficam em `packages/contract/src/papeis.ts`, e erros, em `problemas.ts`. Se o núcleo parece
   errado, mostre o defeito em vez de contorná-lo.
10. **Segredo não entra no repositório.** String de conexão e senha ficam no `.env`, que o Git ignora, e no painel da hospedagem.

## Nomes

- **Negócio em português**, sem acento nem cedilha, igual no contrato, no código e no banco: `Emprestimo`, `inserirEmprestimo`,
  `/problems/multa-pendente`.
- **Padrão e infraestrutura técnica em inglês**: `ExemplarRepository`, `CirculacaoFacade`, `EmprestimoDto`, `Mediator`.
- Pasta, arquivo e caso de uso em kebab-case (`inserir-emprestimo`); tabela e coluna em snake_case.
- Estado em kebab-case, igual no código, no contrato e no banco: "Recebido em parte", no modelo, é `recebido-em-parte`.
- Coluna que só serve ao banco, como `criado_em`, não entra no diagrama de classes. A `versao`, que detecta duas
  gravações ao mesmo tempo, é opcional nele. No código, ela vai nos dados da raiz, e o repositório a confere ao gravar.
- Textos da tela, mensagens de erro, nomes de teste e comentários em português, com a ortografia normal.
- Mensagem de commit em inglês, com o tipo, o módulo e o critério: `feat(circulacao): refuse the fourth active loan [1.2]`.
- Nenhum sinônimo: se o termo não está no glossário, pergunte.

## Comandos

- `npm run atividade`: em que ponto está cada uma das 15 e a próxima frase. `npm run atividade -- 11 UC01`: dá para começar esta? O que ler?
- `npm run case`: confere o rascunho que você escreveu no JSON de `docs/case/`, completa os ids e as posições e mostra o que mudou.
- `npm run specs`: escreve as specs e os documentos da regra 1 a partir do projeto que está em `docs/case/`.
- `npm run banco`: escreve `docs/analise/banco.md`, o modelo do banco, a partir das migrations, e leva as tabelas ao IACASE. Rode depois de mudar uma, e não o
  edite.
- `npm run novo:modulo -- <modulo> <modulo>…` e `npm run novo:fatia -- <modulo>/<caso-de-uso>`: use-os em vez de criar as pastas à mão. O
  teste da fatia nasce com os critérios da spec.
- As linhas com `[novo:modulo]`, `[novo:fatia]` e `[specs:…]` são marcadores desses comandos. Não as apague nem as mova.
- `npm test -- <parte do caminho>`: só os testes daquele arquivo.
- `npm run verificar`: da atividade 12 em diante, antes de dizer que terminou.

## Antes de dizer que terminou

1. Mudou código, da atividade 12 em diante? `npm run verificar` passou, e você mostra a tabela que ele imprimiu. Antes dela, basta a conferência que o roteiro
   pede: a tabela só falaria do que veio com o esqueleto.
2. O caso de uso está como `Implementada` na spec, e as tarefas feitas, marcadas em `tasks.md`.
3. Você diz o que não fez e o que não conseguiu conferir.
