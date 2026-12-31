# Plano de implementação: [CONTEXTO]

**Spec**: [spec.md](spec.md)

## Decisões do contexto

- **ADRs aplicadas**: [número e título de cada ADR de `docs/adr/` que as fatias deste contexto seguem, e o que ela obriga aqui]
- **Do sistema todo**: [cada `RNFnn` que vale para tudo, como o contexto o atende e o que o prova]
- **Fica para outro caso de uso**: [`UCnn`: o que esta fatia deixou para ele, numa linha. Quem o especificar lê daqui e apaga a linha]

## UCnn · [Caso de uso]

### Contrato

- [operação, método e rota em `contracts/openapi/`, e quem pode chamá-la]
- [as tabelas que ela lê e grava]

### Estrutura

- **Domínio**: [em que agregado e em que método mora cada `RN-nn` e cada recusa sem número]
- **Estados**: [nenhum; ou de, para, evento e condição, como em `docs/dominio.md`]
- **Outro módulo**: [nenhum; ou pergunta pela fachada, no `prepare`; ou avisa por evento, no `afterCommit`]
- **Requisitos não funcionais**: [nenhum além dos do sistema todo; ou como a fatia atende cada um e o que o prova]
- **Tela**: [nenhuma; ou o arquivo em `apps/web/src/paginas/`, o tipo de tela, quem a vê e os campos do requisito]

### Testes

| Critério | Resposta da API | Domínio | Fatia, em memória | Banco | API |
|---|---|---|---|---|---|
| `[1.1]` | [código HTTP e `/problems/...`, como no contrato] | [o que confere] | [o que confere] | [só o que depende do banco] | [caminho completo] |

**Valores-limite**: [cada limite com um valor de cada lado, e de que regra ele vem]
