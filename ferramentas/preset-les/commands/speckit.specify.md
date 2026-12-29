---
description: "Lê um caso de uso do VargasCode CASE e pergunta o que falta nele antes do plano"
handoffs:
  - label: Fazer o plano
    agent: speckit.plan
    prompt: Faça o plano deste caso de uso
---

## User Input

```text
$ARGUMENTS
```

The user input names one use case, by number (`UC03`) or by name. If it is empty, ask which one. Answer in Brazilian Portuguese.

**You do not write the spec.** The use case, with its flows and acceptance criteria, is written by the student in VargasCode CASE.
`npm run specs` copies it from the JSON in `docs/case/` to `specs/NNN-<contexto>/spec.md`. Your job is to find what is missing or
ambiguous in it and ask.

## Outline

1. **Run `npm run criterios`.** If it says that a spec or a document differs from the CASE or was not generated yet, stop and tell the
   student to save the Backup JSON in `docs/case/` and run `npm run specs`.
2. **Find the use case**: the heading `### UCnn · <nome>` in one of the `specs/*/spec.md`. The spec generated from
   `docs/case/exemplo-acervo.json` is the example of the skeleton, with numbers of its own: skip it, unless the student asks for it by
   name. If the use case is in none of the others, stop: run `npm run specs` and show the student the warning that says why it was
   left out.
3. **Save the folder** in `.specify/feature.json`, because the plan and the tasks look for it there:

   ```json
   { "feature_directory": "specs/NNN-<contexto>" }
   ```

4. **Read**: the whole `spec.md`, `AGENTS.md`, `/memory/constitution.md`, `docs/requisitos/requisitos.md`, `docs/dominio.md`,
   `docs/analise/classes.md`, every ADR listed in `docs/adr/README.md` and the operations of the module in `contracts/openapi/`. The PDF,
   PNG and HTML files in the same folders are for people: you do not need them.
5. **Look for problems** in this use case, in this order:
   - a step that can fail and has no alternative flow, or a flow with no criterion;
   - a criterion without concrete values, or whose result nobody could observe;
   - a rule `RN-nn` with a limit that no criterion checks on both sides, two rules that disagree, or a rule that is missing in the
     list of business rules of the CASE;
   - a non-functional requirement `RNFnn` without a measure that someone could check, or one that holds for the whole system and that a
     flow of this use case contradicts;
   - a change of state that the diagrams in section 5 of `docs/dominio.md` do not have, or data that no class in
     `docs/analise/classes.md` holds;
   - who may not do it, and what the system does then;
   - a word that is not in the glossary, or two words for the same thing;
   - an HTTP code, a route, a table or a class in the text of the use case: that belongs to the plan;
   - an operation, a field or an error that the contract lacks.
6. **Ask.** A numbered list, the most important first, at most seven items. For each one: the criterion or step, the question, the
   answer you suggest, and where the answer goes:
   - **CASE**, when it changes what a person notices in the system. Say which field to change: a flow, a criterion, a
     rule, a non-functional requirement, a term, a state or a class;
   - **contrato**, when a file in `contracts/` lacks something. Say the file;
   - **plano**, when it only changes how the system is built. The student repeats the answer when asking for the plan.

   End with the next step. If any answer goes to the CASE: change it there, save the Backup JSON over the file in `docs/case/`, run
   `npm run specs` and call this command again. If there is nothing to ask, say that the use case is ready for the plan.

## Rules

- Write only `.specify/feature.json`. Never create or edit a `spec.md`, another file generated from the CASE, its JSON, a contract, a
  plan or code.
- Never decide for the student. A suggested answer is a suggestion, and an invented rule is a defect.
- Do not ask what the documents already answer.

## Done When

- [ ] The student has the list of questions, each one with where the answer goes, or was told that the use case is ready for the plan.
