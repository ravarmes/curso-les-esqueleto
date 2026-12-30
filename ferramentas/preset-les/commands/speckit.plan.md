---
description: "Escreve o plan.md do caso de uso: contratos, fronteiras, a resposta da API e o nível de teste de cada critério"
handoffs:
  - label: Criar as tarefas
    agent: speckit.tasks
    prompt: Quebre o plano em tarefas
scripts:
  sh: scripts/bash/setup-plan.sh --json
  ps: scripts/powershell/setup-plan.ps1 -Json
  py: scripts/python/setup_plan.py --json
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
2. If `plan.md` already exists in the feature folder, read it before anything else: a new use case extends the plan, and the
   decisions already there stay.
3. Run `{SCRIPT}` from the repository root and parse the JSON for `FEATURE_SPEC`, `IMPL_PLAN` and `FEATURE_DIR`.
4. Read `FEATURE_SPEC`, `AGENTS.md`, `/memory/constitution.md`, `docs/requisitos/requisitos.md`, `docs/dominio.md`,
   `docs/analise/classes.md`, every ADR listed in `docs/adr/README.md`, and the files of the module in `contracts/openapi/` and
   `contracts/db/migrations/`. Read the module code, if it exists.
5. Write `IMPL_PLAN` following the structure of its template:
   - **Contratos e decisões**: the operations, errors and tables the slice uses, and the ADRs that apply, with what each one
     requires here. If the contract lacks something, say exactly what and in which file. The contract changes there first.
   - **Requisitos não funcionais**: for each `RNFnn` in the spec, how the slice meets it and what proves it: a test, a measurement
     with its command, or an automatic check. If meeting it takes an architecture decision that no ADR records, ask for the ADR.
   - **Estrutura e fronteiras**: in which aggregate or value object each `RN-nn` of the spec lives, the slices, and whether the slice asks
     another module (through its facade, in `prepare`, before the transaction) or notifies it (after the `COMMIT`).
     - The classes, their categories and their aggregates are the ones in `docs/analise/classes.md`, for the context of the spec. Put each
       rule in one of them, and name the method. A rule that one object cannot check alone, such as a code that never repeats, lives in
       the slice and in a constraint of the table: say so. If the slice needs a class or an attribute that is not there, stop and say
       what to change in the class diagram of the CASE. A new method in a class that is there stays in the code: name it here.
     - If the slice changes the state of an entity, cite the transition of `docs/dominio.md`, section 5: from, to, event and condition.
     - The context map, in section 3, says which modules talk to each other, what passes and whether it is a question or a notice.
     - If the slice asks a module that has no code yet, the plan includes the least of it: the table, the facade in `publico/` and the test
       data. Its screens and its other operations wait for their own use case.
     - If the slice depends on an outside service that the team cannot reach, plan the port and a fake adapter for the tests and the local
       machine. Online, the fake one only answers if an environment variable turns it on; without it, the slice refuses.
   - **Estratégia de testes**: one table row for each criterion of the use case: what the API answers (HTTP status and
     `/problems/...` type, as declared in the contract), the lowest level that proves it, and the limit values, with one value on
     each side of every limit. Every actor of the use case, the secondary one too, has a test that proves they can use it. The spec speaks the language of the business; this column is where it becomes HTTP.
6. Check the plan against the constitution. If something breaks a principle, stop and explain; do not justify the exception.

## Rules

- Write only `plan.md`. Never edit `spec.md` or the other files generated from VargasCode CASE. If the plan shows that the use case is
  wrong or incomplete, stop and say what to change there.
- Do not create `research.md`, `data-model.md`, `quickstart.md` or a `contracts/` folder inside the spec:
  the contract of this project lives only in `contracts/`, at the repository root.
- Do not write code, migrations or OpenAPI in this command.
- Do not add dependencies. If one seems necessary, ask, because a new dependency is an architecture decision.
- Open questions go to the chat, for the student to decide, and not to the plan as assumptions.

## Done When

- [ ] `plan.md` covers every criterion of the use case, and the student was told its path, the open questions and what is missing
      in the contract, if anything is.
