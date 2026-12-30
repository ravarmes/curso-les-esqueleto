# Modelo do banco

<!-- Gerado pelo comando npm run banco, a partir de contracts/db/migrations.
     Não edite: mude o banco numa migration nova e rode o comando de novo. -->

Um diagrama por schema, que é o banco de um módulo. `PK` é a chave primária e `FK`, a chave estrangeira. A chave estrangeira só existe
dentro do schema: o `id` que vem de outro módulo é uma coluna comum. Quando o nome da coluna deixa reconhecer a
tabela, como em `obra_id` e `obras`, a nota ao lado diz de quem é.

## acervo

```mermaid
erDiagram
  obras {
    uuid id PK
    text titulo
    jsonb autores
    text assunto
    text isbn
    timestamptz criado_em
  }
```

## auth

```mermaid
erDiagram
  accounts {
    uuid id PK
    text email
    text display_name
    text role
    text password_hash
    boolean active
    timestamptz created_at
  }
  sessions {
    text id PK
    uuid user_id FK
    text csrf_token
    timestamptz created_at
    timestamptz expires_at
  }
  accounts ||--o{ sessions : user_id
```

## auditoria

```mermaid
erDiagram
  eventos {
    uuid id PK
    timestamptz ocorrido_em
    text request_id
    uuid ator_id
    text papel_ator
    text acao
    text tipo_recurso
    text recurso_id
    text resultado
    text motivo
    jsonb alteracoes
    text trace_id
  }
```
