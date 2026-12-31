---
description: "Lê um caso de uso do VargasCode IACASE e pergunta o que falta nele, sem escrever a spec"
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

Run `npm run atividade -- 11 UCnn`, read `docs/agente/LEIA-ME.md` and `docs/agente/11-especificar-a-fatia.md`, and follow it from the
branch to the end of **Parada 1**: only the questions. Never create or edit a `spec.md`: it comes from VargasCode IACASE.
