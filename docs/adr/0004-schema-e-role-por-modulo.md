# ADR-0004: Um schema e uma role de banco por módulo

- **Status**: Aceita
- **Data**: 2026-12-28

## Contexto

A fronteira da ADR-0003 vale para o código. No banco, uma consulta ainda poderia juntar as tabelas de dois módulos, e a dependência
voltaria sem ninguém ver.

## Decisão

Nós vamos dar a cada módulo um schema e uma role que só alcança esse schema. Entre schemas não há chave estrangeira: um módulo guarda o
`id` do que é do outro.

## Consequências

- Positivas: o PostgreSQL recusa a consulta que atravessa a fronteira, e o `npm test -- migrations` acusa a permissão, a chave ou a visão
  que a fura.
- Negativas: o banco não garante que o `id` de outro módulo existe. Quem confere é a fatia, pela fachada, antes de gravar.
