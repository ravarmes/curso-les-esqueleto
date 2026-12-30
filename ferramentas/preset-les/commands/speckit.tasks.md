---
description: "Quebra o plano em tarefas curtas, com o teste sempre antes do código"
scripts:
  sh: scripts/bash/setup-tasks.sh --json
  ps: scripts/powershell/setup-tasks.ps1 -Json
  py: scripts/python/setup_tasks.py --json
---

## User Input

```text
$ARGUMENTS
```

Consider the user input before proceeding, if it is not empty. Write all content in Brazilian Portuguese.

## Outline

1. **Find the spec.** `.specify/feature.json` says which folder is in use. It is not in Git: if it is missing, or if the user asks
   for another spec, write the folder of that spec there, as `{ "feature_directory": "specs/NNN-<contexto>" }`. If more than one
   use case could be meant, ask.
2. Run `{SCRIPT}` from the repository root and parse the JSON for `FEATURE_DIR` and `TASKS_TEMPLATE_CONTENT`.
3. Read `spec.md` and `plan.md` in `FEATURE_DIR`, `AGENTS.md`, `docs/dominio.md` and `docs/analise/classes.md`, for the names of the
   classes, attributes, methods and states, and the code of the module, if it exists.
4. Write `FEATURE_DIR/tasks.md` following the structure of the template: contract and database, domain, repository, slice, screen
   and verification, in this order: `npm run novo:fatia` registers the slice in `module.ts`, and there it needs the
   repository. If `tasks.md` already exists, keep the finished tasks and append the new ones, continuing the numbering.

## Rules

- **The test comes first**: each behavior task names the test that must fail before the code that makes it pass.
- **Format**: `- [ ] T001 Descrição com o caminho do arquivo (`[1.1]`)`. Every task cites the criteria it closes, and every criterion
  of the use case appears in at least one task.
- **Non-functional requirements**: each `RNFnn` that the plan says needs a proof, and that no test or automatic check covers yet, gets a
  task of its own that writes that proof. The ones the project already proves need no task.
- **Small tasks, but not tiny**: each one ends in a commit with the tests green. Join in one task what is born from the same code, such as
  the criteria that one method closes. Aim at 15 tasks or fewer for a use case, and never write a task with nothing to do.
- **Use the project commands** instead of creating files by hand: `npm run novo:modulo -- <modulo>` and
  `npm run novo:fatia -- <modulo>/<caso-de-uso>`.
- Write only `tasks.md`. Do not write code, and do not edit `spec.md`, in this command.

## Done When

- [ ] `tasks.md` covers every criterion of the use case, and the student was told its path and the first task to do.
