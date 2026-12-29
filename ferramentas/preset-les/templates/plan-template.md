# Plano de implementação: [CONTEXTO]

**Spec**: [spec.md](spec.md)

## 1. Contratos e decisões

- **Contratos**: [operações em `contracts/openapi/` e migrations em `contracts/db/migrations/` que a fatia usa; o que
  falta neles muda lá, antes do código]
- **ADRs aplicadas**: [número e título de cada ADR de `docs/adr/` que a fatia segue, e o que ela obriga aqui]
- **Requisitos não funcionais**: [nenhum; ou cada `RNFnn` da spec, também os do sistema todo, como a fatia o atende e o que o prova: um
  teste, uma medição ou uma verificação automática]

## 2. Estrutura e fronteiras

- **Domínio**: [agregado, entidades e objetos de valor, como em `docs/analise/classes.md`, e em qual deles e em que método mora cada
  `RN-nn`]
- **Estados**: [nenhum; ou cada transição de `docs/dominio.md` que a fatia faz: de, para, evento e condição]
- **Fatias**: [`fatias/<caso-de-uso>/`, uma por caso de uso]
- **Outro módulo**: [nenhum; ou pergunta pela fachada, no `prepare`; ou avisa por evento, no `afterCommit`]

## 3. Estratégia de testes

| Critério | Resposta da API | Domínio | Fatia, em memória | Banco | API |
|---|---|---|---|---|---|
| `[1.1]` | [código HTTP e `/problems/...`, como no contrato] | [o que confere] | [o que confere] | [só o que depende do banco] | [caminho completo] |

**Valores-limite**: [cada limite com um valor de cada lado, e de que regra ele vem]
