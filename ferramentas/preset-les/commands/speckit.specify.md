---
description: "Especifica um caso de uso em specs/NNN-<capacidade>/spec.md, com critérios [n.n]"
strategy: wrap
---

{CORE_TEMPLATE}

## Regras do curso

These rules override anything above that conflicts with them. Write all content in Brazilian Portuguese.

1. **Read first**: `AGENTS.md`, the requirements document in `docs/requisitos/`, the domain model in `docs/dominio.md`, the
   use cases in `docs/analise/`, the ADRs in `docs/adr/` and the operations of the module in `contracts/openapi/`. If the
   requirements document or the use case cannot be found or read, stop and say which file is missing. Never invent a
   business rule: every `RN-nn` in the spec exists in the requirements document.
2. **One folder per capability**: if a spec of the same capability already exists in `specs/`, add the use case to it as a new
   story, with the next story number. Create a new `NNN-<capacidade>` folder only for a new capability. Name it with the
   words of the domain model, in Portuguese without accents. Either way, save the chosen folder in `.specify/feature.json`,
   as described above: the plan and the tasks look for it there.
3. **Follow the template exactly**: one `### História N · <caso de uso>` per use case, `**Situação**: Especificada`, and the
   criteria as `- **[N.M]** **Dado** … **quando** … **então** …`. Do not add user stories, priorities, functional
   requirement lists or success criteria sections.
4. **Criteria are concrete**: use real values and an observable result. HTTP status codes and `/problems/...` types belong in
   the criteria, because the contract already declares them. Every alternative flow of the use case has at least one
   criterion, and each criterion cites its `RN-nn` when there is one. If the contract lacks an operation, a field or an
   error that a criterion needs, list what is missing instead of inventing it.
5. **No checklist file**: do not create `checklists/`. Report the doubts in the chat, and let the student decide.
6. **Never change** a criterion of a story whose situation is `Implementada`.
