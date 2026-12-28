---
description: "O mesmo que o specify: lê um caso de uso e pergunta o que falta nele, sem escrever a spec"
handoffs:
  - label: Fazer o plano
    agent: speckit.plan
    prompt: Faça o plano deste caso de uso
---

## User Input

```text
$ARGUMENTS
```

The original version of this command writes the answers into the spec. In this project nobody writes there: `spec.md` is generated
from the use case in VargasCode CASE by `npm run specs`, which would erase the answers.

Read `.specify/presets/les/commands/speckit.specify.md` and do exactly what it says, for the use case in the user input. Do not edit
any `spec.md`.
