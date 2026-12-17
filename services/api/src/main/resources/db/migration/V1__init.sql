-- v0.1.0: platform foundation.
-- pgvector is enabled up front; embeddings arrive in v0.5.0.
CREATE EXTENSION IF NOT EXISTS vector;

-- Key/value facts about this installation (schema owner, created time).
CREATE TABLE app_meta (
    key        text PRIMARY KEY,
    value      text NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO app_meta (key, value) VALUES ('installed_version', '0.1.0');
