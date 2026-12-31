# Plano de implementação: Acervo

**Spec**: [spec.md](spec.md)

> Este é o exemplo do esqueleto, tirado do sistema da biblioteca. Ele sai do projeto no começo da atividade 07.

## Decisões do contexto

- **ADRs aplicadas**: as que já vêm prontas. A 0003 pede que outro módulo entre só pela fachada, `AcervoFacade`; a 0004, um schema e uma role só do Acervo.
- **Do sistema todo**: `RNF02`. As duas rotas ficam fora da lista de rotas públicas, e o teste de `apps/api-node/src/app.e2e.test.ts` chama cada uma
  sem login e espera `401`.

## UC01 · Catalogar obra

### Contrato

- `catalogarObra`, `POST /api/v1/acervo/obras`, só do administrador
- grava em `acervo.obras`

### Estrutura

- **Domínio**: a `RN-01` mora em `Isbn.de`. A `RN-02` depende das outras obras, que o agregado não vê: a fatia a confere pelo repositório, e o `UNIQUE` da
  tabela a garante.
- **Estados**: nenhum. A obra não muda de situação.
- **Outro módulo**: nenhum. Quem precisar do título de uma obra usa `AcervoFacade.buscarObra`, no preparo do caso de uso.
- **Requisitos não funcionais**: `RNF01`. O `handle` declara o que aconteceu com `emit`, e o mediador grava a auditoria na mesma transação. O teste da fatia confere o
  registro do cadastro e o da tentativa negada.
- **Tela**: `apps/web/src/paginas/Acervo.tsx`, um formulário com os campos do `RF01`, só do administrador. A recusa da `RN-02` aparece no campo do ISBN.

### Testes

| Critério | Resposta da API | Domínio | Fatia, em memória | Banco | API |
|---|---|---|---|---|---|
| `[1.1]` | `201`, com `Location` | textos e ISBN normalizados | a obra gravada e o evento `obra.catalogada` | a obra volta igual | caminho completo |
| `[1.2]` | `400 /problems/validation-error`, com o campo | dígito verificador e limites | nada é gravado | | a recusa |
| `[1.3]` | `409 /problems/isbn-ja-cadastrado` | | com e sem hífens; duas obras sem ISBN | dois cadastros ao mesmo tempo | a recusa |
| `[1.4]` | `403 /problems/forbidden` | | o evento `authz.denied` | | a recusa |

**Valores-limite**: título com 200 e 201 caracteres; 0, 20 e 21 autores; ISBN com 12, 13 e 14 dígitos; ISBN-10 terminado em `x`.

## UC02 · Consultar obra

### Contrato

- `consultarObra`, `GET /api/v1/acervo/obras/{obraId}`, dos dois papéis
- lê `acervo.obras`

### Estrutura

- **Domínio**: nada de novo
- **Estados**: nenhum
- **Outro módulo**: nenhum
- **Requisitos não funcionais**: nenhum além dos do sistema todo
- **Tela**: a mesma do UC01, com a consulta pelo identificador, para os dois papéis

### Testes

| Critério | Resposta da API | Domínio | Fatia, em memória | Banco | API |
|---|---|---|---|---|---|
| `[2.1]` | `200` | | a consulta não gera auditoria | a obra volta igual | caminho completo |
| `[2.2]` | `404 /problems/not-found`; `400` se não for UUID | | as duas recusas | | a recusa |
