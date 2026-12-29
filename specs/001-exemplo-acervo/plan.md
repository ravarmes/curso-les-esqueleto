# Plano de implementação: Acervo

**Spec**: [spec.md](spec.md)

> Este é o exemplo do esqueleto, tirado do sistema da biblioteca. Leia, use como modelo e apague com
> `npm run remover:exemplo` quando a sua primeira fatia estiver verde.

## 1. Contratos e decisões

- **Contratos**: `contracts/openapi/paths/acervo.yaml` e `contracts/db/migrations/0002_acervo.sql`.
- **ADRs aplicadas**: no seu projeto, liste aqui as ADRs de `docs/adr/` que a fatia segue. O exemplo segue as que a
  disciplina fixa: a stack, o monólito modular e um schema com role própria para o módulo.
- **Requisitos não funcionais**:
  - `RNF01`: o `handle` declara o que aconteceu com `emit`, e o mediador grava a auditoria na mesma transação. O teste da fatia confere
    o registro do cadastro e o da tentativa negada.
  - `RNF02`, do sistema todo: as duas rotas ficam fora da lista de rotas públicas. O teste de `apps/api-node/src/app.e2e.test.ts` chama
    cada rota sem login e espera `401`.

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

- **Domínio**: as classes de `docs/analise/classes.md`. A `RN-01` mora em `Isbn.de`. A `RN-02` depende das outras obras, que o
  agregado não vê: a fatia a confere pelo repositório, e o `UNIQUE` da tabela a garante.
- **Estados**: nenhum. A obra não muda de situação.
- O domínio não importa SQL nem HTTP, e a fatia não importa `infraestrutura/`.
- O Acervo não pergunta nada a outro módulo. Quem precisar do título de uma obra usa `AcervoFacade.buscarObra`, no preparo
  do caso de uso.

## 3. Estratégia de testes

A spec diz o que a pessoa percebe. A segunda coluna diz como a API responde a isso.

| Critério | Resposta da API | Domínio | Fatia, em memória | Banco | API |
|---|---|---|---|---|---|
| `[1.1]` | `201`, com `Location` | textos e ISBN normalizados | a obra gravada e o evento `obra.catalogada` | a obra volta igual | caminho completo |
| `[1.2]` | `400 /problems/validation-error`, com o campo | dígito verificador e limites | nada é gravado | | a recusa |
| `[1.3]` | `409 /problems/isbn-ja-cadastrado` | | com e sem hífens; duas obras sem ISBN | dois cadastros ao mesmo tempo | a recusa |
| `[1.4]` | `403 /problems/forbidden` | | o evento `authz.denied` | | a recusa |
| `[2.1]` | `200` | | a consulta não gera auditoria | a obra volta igual | caminho completo |
| `[2.2]` | `404 /problems/not-found`; `400` se não for UUID | | as duas recusas | | a recusa |

**Valores-limite**: título com 200 e 201 caracteres; 0, 20 e 21 autores; ISBN com 12, 13 e 14 dígitos; ISBN-10 terminado em `x`.
