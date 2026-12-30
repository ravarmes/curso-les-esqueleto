-- A identidade da aplicação, o login e a auditoria. Esta migration é do núcleo: não a edite.
-- As roles dos seus módulos nascem na migration de cada um (npm run novo:modulo).
DO $$
BEGIN
  -- `app` é a identidade da API: recebe as roles dos módulos, mas não herda permissão nenhuma (NOINHERIT).
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app') THEN
    CREATE ROLE app NOLOGIN NOINHERIT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'mod_auth') THEN
    CREATE ROLE mod_auth NOLOGIN;
  END IF;
END
$$;

-- Quem conecta é o dono do banco, e o PostgreSQL só deixa vestir uma role que lhe foi concedida com SET.
GRANT app TO CURRENT_USER WITH INHERIT FALSE, SET TRUE;
GRANT mod_auth TO app;
GRANT mod_auth TO CURRENT_USER WITH INHERIT FALSE, SET TRUE;

CREATE SCHEMA IF NOT EXISTS auth;
CREATE SCHEMA IF NOT EXISTS auditoria;
GRANT USAGE ON SCHEMA auth TO mod_auth;
GRANT USAGE ON SCHEMA auditoria TO mod_auth;

-- O papel não tem CHECK: a lista mora em packages/contract/src/papeis.ts, e `criarConta` a confere.
CREATE TABLE auth.accounts (
  id            uuid        PRIMARY KEY,
  email         text        NOT NULL UNIQUE CHECK (email = lower(email)),
  display_name  text        NOT NULL,
  role          text        NOT NULL,
  password_hash text        NOT NULL,
  active        boolean     NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE auth.sessions (
  id         text        PRIMARY KEY,
  user_id    uuid        NOT NULL REFERENCES auth.accounts(id) ON DELETE CASCADE,
  csrf_token text        NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);

CREATE INDEX sessions_user_idx ON auth.sessions (user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON auth.accounts TO mod_auth;
GRANT SELECT, INSERT, UPDATE, DELETE ON auth.sessions TO mod_auth;

-- A trilha de auditoria só recebe acréscimos: nenhuma role de módulo altera ou apaga um evento. Ler, só o módulo da tela de
-- histórico, se houver uma, com um GRANT SELECT na migration dele.
CREATE TABLE auditoria.eventos (
  id           uuid        PRIMARY KEY,
  ocorrido_em  timestamptz NOT NULL DEFAULT now(),
  request_id   text        NOT NULL,
  ator_id      uuid,
  papel_ator   text,
  acao         text        NOT NULL,
  tipo_recurso text        NOT NULL,
  recurso_id   text,
  resultado    text        NOT NULL CHECK (resultado IN ('sucesso', 'negado', 'erro')),
  motivo       text,
  alteracoes   jsonb,
  trace_id     text
);

CREATE INDEX eventos_recurso_idx ON auditoria.eventos (tipo_recurso, recurso_id, id DESC);

GRANT INSERT ON auditoria.eventos TO mod_auth;
