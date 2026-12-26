-- O módulo de exemplo Acervo (spec 001): a role, o schema e a tabela dele.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'mod_acervo') THEN
    CREATE ROLE mod_acervo NOLOGIN;
  END IF;
END
$$;

-- `app` é quem a API usa; quem conecta é o dono do banco, e precisa da concessão para vestir a role.
GRANT mod_acervo TO app;
GRANT mod_acervo TO CURRENT_USER WITH INHERIT FALSE, SET TRUE;

CREATE SCHEMA IF NOT EXISTS acervo;
GRANT USAGE ON SCHEMA acervo TO mod_acervo;

CREATE TABLE acervo.obras (
  id        uuid        PRIMARY KEY,
  titulo    text        NOT NULL,
  autores   jsonb       NOT NULL,
  assunto   text        NOT NULL,
  isbn      text        UNIQUE,
  criado_em timestamptz NOT NULL DEFAULT now()
);

-- Só o que as fatias usam: catalogar insere, consultar lê.
GRANT SELECT, INSERT ON acervo.obras TO mod_acervo;

-- Todo caso de uso que grava deixa rastro, com a role do próprio módulo.
GRANT USAGE ON SCHEMA auditoria TO mod_acervo;
GRANT INSERT ON auditoria.eventos TO mod_acervo;
