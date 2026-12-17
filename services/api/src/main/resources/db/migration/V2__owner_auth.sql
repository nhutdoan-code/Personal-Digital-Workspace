-- v0.1.5: the workspace has exactly one owner, so there is no user table and no username.
-- One password (Argon2id hash) plus one-time recovery codes (SHA-256 of a 75-bit random code).
CREATE TABLE owner_auth (
    id            smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    password_hash text        NOT NULL,
    updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE recovery_code (
    id         bigserial PRIMARY KEY,
    code_hash  char(64)    NOT NULL UNIQUE,
    created_at timestamptz NOT NULL DEFAULT now(),
    used_at    timestamptz
);

UPDATE app_meta SET value = '0.1.5', updated_at = now() WHERE key = 'installed_version';
