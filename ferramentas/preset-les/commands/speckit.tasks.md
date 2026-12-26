---
description: "Quebra o plano em tarefas curtas, com o teste sempre antes do código"
strategy: wrap
---

{CORE_TEMPLATE}

## Regras do curso

These rules override anything above that conflicts with them. Write all content in Brazilian Portuguese.

1. **Tests are mandatory** and come first: each behavior task names the test that must fail before the code that makes it pass.
2. **Order of the phases**: contract and database, domain, slice, screen and verification, as in the template. Do not add
   setup, foundational or polish phases, `[P]` or `[US1]` labels, dependency graphs or parallel execution examples.
3. **Format**: `- [ ] T001 Descrição com o caminho do arquivo (`[1.1]`)`. Every task cites the criteria it closes, and every
   criterion of the story appears in at least one task.
4. **Use the project commands** instead of creating files by hand: `npm run novo:modulo -- <modulo>` and
   `npm run novo:fatia -- <modulo>/<caso-de-uso>`.
5. **Small tasks**: each one ends in a commit with the tests green.
6. If `tasks.md` already exists for this capability, keep the finished tasks and append the new ones, continuing the numbering.
