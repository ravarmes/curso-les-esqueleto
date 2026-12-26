# O contrato do banco

O schema de cada módulo, em arquivos SQL numerados. O servidor aplica os que faltam ao subir, na ordem.

## Regras das migrations

- O nome é `NNNN_descricao.sql`, com quatro dígitos em sequência. `npm run novo:modulo` já escolhe o número.
- **Migration aplicada não se edita.** O servidor guarda o checksum de cada uma e se recusa a subir se um arquivo
  aplicado mudou. Mudança de schema é uma migration nova. Na sua máquina o banco nasce vazio a cada partida, então
  a regra só passa a doer depois da primeira implantação.
- Todo nome de tabela vem com o schema na frente: `acervo.obras`, nunca só `obras`.
- Referência a outro módulo é só o identificador, sem `REFERENCES`.
- A migration de um módulo cria a role e o schema dele e concede só o necessário.

## Schemas e roles

Acrescente uma linha por módulo.

| Módulo | Role | Schema | O que a role pode |
|---|---|---|---|
| Login (`packages/core`) | `mod_auth` | `auth` | ler e escrever as contas e as sessões |
| Auditoria (`packages/core`) | todas as `mod_*` | `auditoria` | só inserir em `auditoria.eventos` |
<!-- [exemplo:inicio] -->
| Acervo (exemplo) | `mod_acervo` | `acervo` | ler e escrever `acervo.obras` |
<!-- [exemplo:fim] -->

A API trabalha com a role `app`, que não tem permissão nenhuma. A cada caso de uso, a unidade de trabalho veste a role
do módulo até o fim da transação. Consulta feita fora do mediador é recusada pelo banco.
