# O contrato do banco

O schema de cada módulo, em arquivos SQL numerados. O servidor aplica os que faltam ao subir, na ordem.

## Regras das migrations

- O nome é `NNNN_descricao.sql`, com quatro dígitos em sequência. `npm run novo:modulo` já escolhe o número.
- **Migration aplicada não se edita.** O servidor guarda o checksum de cada uma e se recusa a subir se um arquivo
  aplicado mudou. Mudança de schema é uma migration nova. Na sua máquina o banco nasce vazio a cada partida, então
  a regra só passa a doer depois da primeira implantação.
- Todo nome de tabela vem com o schema na frente: `vendas.pedidos`, nunca só `pedidos`.
- Referência a outro módulo é só o identificador, sem `REFERENCES`.
- A migration de um módulo cria a role e o schema dele e concede só o necessário.

Escreveu o SQL? `npm test -- migrations` aplica todas num banco vazio e diz o arquivo e o erro.

## Dois registros no mesmo período

Reserva, agenda e consulta costumam ter esta regra. Conferir antes de gravar não basta, porque dois pedidos podem conferir ao mesmo
tempo. Quem garante é o banco:

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE reservas.reservas (
  id      uuid        PRIMARY KEY,
  sala_id uuid        NOT NULL,
  inicio  timestamptz NOT NULL,
  fim     timestamptz NOT NULL,
  CONSTRAINT sala_ocupada EXCLUDE USING gist (sala_id WITH =, tstzrange(inicio, fim) WITH &&)
);
```

A gravação recusada chega ao repositório com `constraint` igual a `sala_ocupada`. Traduza-a para o erro do contrato, como o Acervo faz com o
ISBN repetido.

## Schemas e roles

Uma linha por módulo. O `npm run novo:modulo` acrescenta a do módulo novo.

| Módulo | Role | Schema | O que a role pode |
|---|---|---|---|
| Login (`packages/core`) | `mod_auth` | `auth` | ler e escrever as contas e as sessões |
| Auditoria (`packages/core`) | todas as `mod_*` | `auditoria` | só inserir em `auditoria.eventos` |
| Acervo (exemplo) | `mod_acervo` | `acervo` | ler e escrever `acervo.obras` |

A API trabalha com a role `app`, que não tem permissão nenhuma. A cada caso de uso, a unidade de trabalho veste a role
do módulo até o fim da transação. Consulta feita fora do mediador é recusada pelo banco.
