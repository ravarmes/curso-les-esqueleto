# Plano de implementação: Acervo (exemplo)

**Spec**: [spec.md](spec.md)

## 1. Contratos e decisões

- **Contratos**: `contracts/openapi/paths/acervo.yaml` e `contracts/db/migrations/0002_acervo.sql`.
- **ADRs aplicadas**: no seu projeto, liste aqui as ADRs de `docs/adr/` que a fatia segue. O exemplo segue as quatro que a
  disciplina fixa: monólito modular, fatias verticais, contrato antes do código e auditoria na mesma transação.

## 2. Estrutura e fronteiras

```text
packages/modules/acervo/
├─ dominio/          obra.ts (Obra, TituloDaObra, Isbn) e obra-repository.ts (a porta)
├─ fatias/
│  ├─ catalogar-obra/   handler, endpoint e teste
│  ├─ consultar-obra/   handler, endpoint e teste
│  └─ compartilhado.ts  role do módulo, fábrica do repositório e tradução para o contrato
├─ infraestrutura/   repositório em Kysely e em memória
├─ publico/          a fachada, que outro módulo pode importar
└─ module.ts         liga as fatias às rotas e escolhe o repositório
```

- O domínio não importa SQL nem HTTP, e a fatia não importa `infraestrutura/`.
- O Acervo não pergunta nada a outro módulo. Quem precisar do título de uma obra usa `AcervoFacade.buscarObra`, no preparo
  do caso de uso.

## 3. Estratégia de testes

| Critério | Domínio | Fatia, em memória | Banco | API |
|---|---|---|---|---|
| `[1.1]` | textos e ISBN normalizados | `201`, `Location` e auditoria | a obra volta igual | caminho completo |
| `[1.2]` | dígito verificador e limites | `400` com o campo | | `400` |
| `[1.3]` | | `409` com e sem hífens | dois cadastros ao mesmo tempo | `409` |
| `[1.4]` | | `403` e `authz.denied` | | `403` |
| `[2.1]` | | `200`, sem auditoria | a obra volta igual | caminho completo |
| `[2.2]` | | `404` e `400` | | `404` |
| `[2.3]` | conferido na tela | | | |

**Valores-limite**: título com 200 e 201 caracteres; 0, 20 e 21 autores; ISBN com 12, 13 e 14 dígitos.
