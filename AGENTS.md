# AGENTS.md

As regras deste repositório para qualquer agente de IA e para quem escreve o código. Leia antes de propor ou editar um
arquivo.

## Visão do sistema

[completar: em três ou quatro frases, o que o sistema faz, para quem, e quais papéis o usam. Atividade 01.]

## Módulos

Um por contexto delimitado de `docs/dominio.md`.

[completar: uma linha por módulo, com o nome da pasta, o que ele possui e com quem ele fala. Atividades 02 e 07.]

| Módulo | O que possui | Pergunta a (fachada) | Avisa (evento) |
|---|---|---|---|
| `nome-do-modulo` | | | |

## Glossário

[completar: os termos da linguagem ubíqua que o código usa, copiados da seção 4 de `docs/dominio.md`. Atividade 02.]

| Termo | Módulo | Nome no código |
|---|---|---|
| | | |

## Stack

Node.js 22, TypeScript, Hono, Kysely, Zod, PostgreSQL (PGlite em memória na máquina de quem desenvolve), Vitest, React e Vite.
Dependência nova é decisão de arquitetura: pergunte antes e registre em `docs/adr/`.

## Onde ler antes de escrever código

1. `docs/requisitos/`: o Documento de Requisitos, com as regras `RN-nn`.
2. `docs/dominio.md`: os contextos e os nomes.
3. `docs/adr/README.md`: as decisões que valem.
4. `contracts/openapi/` e `contracts/db/migrations/`: o contrato.
5. `specs/NNN-<capacidade>/`: a spec, o plano e as tarefas do que vai ser feito.
6. `docs/nucleo.md`: o que o núcleo já faz.

## Regras

1. **O contrato vem antes do código.** Rota, campo, erro (`/problems/...`) e tabela mudam primeiro em `contracts/`. Os
   esquemas Zod de `packages/contract` seguem o OpenAPI, e um teste compara os papéis e os códigos de erro.
2. **Migration aplicada não muda.** Depois da primeira implantação, toda mudança de schema é uma migration nova.
3. **O módulo é uma fronteira.** Um módulo importa de outro só o `publico/`. Para perguntar, use a fachada, no `prepare`, antes da
   transação. Para avisar, publique um evento no `afterCommit`, depois do `COMMIT`. Cada módulo tem o próprio schema e a
   própria role, e não há chave estrangeira entre schemas.
4. **O domínio é puro.** `dominio/` não importa Hono, Kysely, `infraestrutura/` nem `fatias/`. A regra de negócio mora no agregado ou no
   objeto de valor, e não no endpoint nem no SQL.
5. **Uma fatia por caso de uso**, em `fatias/<caso-de-uso>/`. Fatia não importa fatia; o que duas usam vai para o domínio ou para
   `fatias/compartilhado.ts`.
6. **O teste vem antes.** Todo critério `[n.n]` da spec tem um teste que o cita, dentro de um `describe` que cita `spec NNN`. Escreva o
   teste, rode e veja falhar pelo motivo certo. Só então escreva o código.
7. **O critério não se enfraquece.** Não apague, não pule e não afrouxe um critério ou um teste para ele passar. Se o critério está
   errado, pare e diga. Quem muda a spec é a pessoa.
8. **Não edite `packages/core`.** Papéis ficam em `packages/contract/src/papeis.ts`, e erros, em `problemas.ts`. Se o núcleo parece
   errado, mostre o defeito em vez de contorná-lo.
9. **Segredo não entra no repositório.** String de conexão e senha ficam no `.env`, que o Git ignora, e no painel da hospedagem.

## Nomes

- **Negócio em português**, sem acento nem cedilha, igual no contrato, no código e no banco: `Emprestimo`, `emprestarExemplar`,
  `/problems/multa-pendente`.
- **Padrão e infraestrutura técnica em inglês**: `ExemplarRepository`, `CirculacaoFacade`, `EmprestimoDto`, `Mediator`.
- Pasta, arquivo e caso de uso em kebab-case (`emprestar-exemplar`); tabela e coluna em snake_case.
- Textos da tela, mensagens de erro, nomes de teste e comentários em português, com a ortografia normal.
- Nenhum sinônimo: se o termo não está no glossário, pergunte.

## Comandos

- `npm run novo:modulo -- <modulo>` e `npm run novo:fatia -- <modulo>/<caso-de-uso>`: use-os em vez de criar as pastas à mão.
- As linhas com `[novo:modulo]` e `[novo:fatia]` são marcadores desses comandos. Não as apague nem as mova.
- `npm test -- <parte do caminho>`: só os testes daquele arquivo.
- `npm run verificar`: antes de dizer que terminou.

## Antes de dizer que terminou

1. `npm run verificar` passou, e você mostra a tabela que ele imprimiu.
2. A história está como `Implementada` na spec, e as tarefas feitas, marcadas em `tasks.md`.
3. Você diz o que não fez e o que não conseguiu conferir.
