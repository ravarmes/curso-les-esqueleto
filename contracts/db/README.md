# O contrato do banco

O schema de cada módulo, em arquivos SQL numerados. O servidor aplica os que faltam ao subir, na ordem.

## Regras das migrations

- O nome é `NNNN_descricao.sql`, com quatro dígitos em sequência. `npm run novo:modulo` já escolhe o número.
- **Migration aplicada não se edita.** O servidor guarda o checksum de cada uma e se recusa a subir se um arquivo
  aplicado mudou. Mudança de schema é uma migration nova. Na sua máquina o banco nasce vazio a cada partida, então
  a regra só passa a doer depois da primeira implantação.
- Todo nome de tabela vem com o schema na frente: `vendas.pedidos`, nunca só `pedidos`.
- O `id` de outra tabela do mesmo módulo é chave estrangeira, com `REFERENCES`, seja do mesmo agregado ou de outro.
- Onde o diagrama de classes diz *no máximo um* do lado de quem guarda o `id`, a coluna leva também `UNIQUE`.
- A restrição que garante uma regra tem o número dela no nome: `CONSTRAINT rn04_devolve_depois_de_emprestar CHECK (…)`. O nome aparece no
  *Modelo do Banco* do VargasCode IACASE e no erro que o código traduz.
- Referência a outro módulo é só o identificador, sem `REFERENCES`.
- A migration de um módulo cria a role e o schema dele e concede só o necessário.

Escreveu o SQL? `npm test -- migrations` aplica todas num banco vazio e diz o arquivo e o erro. Depois, `npm run banco` escreve o modelo do
banco em [`docs/analise/banco.md`](../../docs/analise/banco.md) e avisa quando parece faltar uma chave estrangeira dentro do módulo.

## Herança

A superclasse e as subclasses viram **uma tabela só**. A coluna `tipo` diz a subclasse, e a coluna que só uma delas usa aceita nulo. É o
padrão [*Single Table Inheritance*](https://martinfowler.com/eaaCatalog/singleTableInheritance.html), de Fowler (*Patterns of Enterprise
Application Architecture*, 2002). Com `Pessoa`, `Cliente` e `Funcionario`:

```sql
CREATE TABLE vendas.pessoas (
  id       uuid PRIMARY KEY,
  tipo     text NOT NULL CHECK (tipo IN ('cliente', 'funcionario')),
  nome     text NOT NULL,
  telefone text,
  cargo    text,
  CONSTRAINT cliente_tem_telefone CHECK (tipo <> 'cliente' OR telefone IS NOT NULL),
  CONSTRAINT funcionario_tem_cargo CHECK (tipo <> 'funcionario' OR cargo IS NOT NULL)
);
```

Quem aponta para uma subclasse aponta para a tabela única: `cliente_id uuid NOT NULL REFERENCES vendas.pessoas(id)`. Esse `REFERENCES` não
impede que o `id` seja o de um funcionário. Quem confere o tipo é o código.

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

A gravação recusada chega ao repositório com `constraint` igual a `sala_ocupada`. Traduza-a para um erro
do contrato, com status `409`.

## Schemas e roles

Uma linha por módulo. O `npm run novo:modulo` acrescenta a do módulo novo.

| Módulo | Role | Schema | O que a role pode |
|---|---|---|---|
| Login (`packages/core`) | `mod_auth` | `auth` | ler e escrever as contas e as sessões |
| Auditoria (`packages/core`) | todas as `mod_*` | `auditoria` | só inserir em `auditoria.eventos` |
| Acervo (exemplo) | `mod_acervo` | `acervo` | ler e escrever `acervo.obras` |

A API trabalha com a role `app`, que não tem permissão nenhuma. A cada caso de uso, a unidade de trabalho veste a role
do módulo até o fim da transação. Consulta feita fora do mediador é recusada pelo banco.
