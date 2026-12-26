---
description: "Especifica um caso de uso em specs/NNN-<capacidade>/spec.md, com critérios [n.n]"
handoffs:
  - label: Fazer o plano
    agent: speckit.plan
    prompt: Faça o plano desta história
---

## User Input

```text
$ARGUMENTS
```

The user input names the use case to specify. If it is empty, ask which one. Write all content in Brazilian Portuguese.

## Outline

1. **Read first**: `AGENTS.md`, `/memory/constitution.md`, the requirements document in `docs/requisitos/`, the domain model in
   `docs/dominio.md`, the use cases in `docs/analise/`, every ADR listed in `docs/adr/README.md` and the operations of the module
   in `contracts/openapi/`. If the requirements document or the use case cannot be found or read, stop and say which file is
   missing.
2. **Choose the folder**, one per capability. If a spec of the same capability already exists in `specs/`, the use case enters it
   as a new story, with the next story number. Create a new `specs/NNN-<capacidade>/` only for a new capability, with the next
   three-digit number and the words of the domain model, in Portuguese without accents.
3. **Save the folder** in `.specify/feature.json`, because the plan and the tasks look for it there:

   ```json
   { "feature_directory": "specs/NNN-<capacidade>" }
   ```

4. **Write `spec.md`** following the structure of `.specify/templates/overrides/spec-template.md` exactly: one
   `### História N · <caso de uso>` per use case, with `**Situação**: Especificada`, and the criteria as
   `- **[N.M]** **Dado** … **quando** … **então** …`.
5. **Run `npm run criterios`**. It must list the new story and all of its criteria, without errors.

## Rules

- Never invent a business rule: every `RN-nn` in the spec exists in the requirements document. If a rule is missing or two of them
  disagree, ask.
- Criteria are concrete: real values and an observable result. HTTP status codes and `/problems/...` types belong in the criteria,
  because the contract already declares them. Every alternative flow of the use case has at least one criterion, and each criterion
  cites its `RN-nn` when there is one.
- If the contract lacks an operation, a field or an error that a criterion needs, list what is missing instead of inventing it.
- Never change a criterion of a story whose situation is `Implementada`.
- Write only `spec.md` and `.specify/feature.json`. Do not write code, contracts, plans or checklists in this command.

## Done When

- [ ] The story is in `spec.md`, `npm run criterios` reads it, and the student was told its path, the open questions and what is
      missing in the contract, if anything is.
