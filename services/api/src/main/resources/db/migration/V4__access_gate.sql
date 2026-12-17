-- v0.2.0 Access Gate. One owner (owner_auth, V2) plus guests invited by the owner.
-- A guest key is shown once when the invite is made; only its SHA-256 is stored. An invite names the
-- projects it may read, expires, and can be revoked at any time (open guest sessions end with it).
CREATE TABLE guest_invite (
    id           bigserial PRIMARY KEY,
    label        text        NOT NULL CHECK (length(label) BETWEEN 1 AND 80),
    key_hash     char(64)    NOT NULL UNIQUE,
    projects     jsonb       NOT NULL,            -- [{"id": "...", "name": "..."}], read-only scope
    created_at   timestamptz NOT NULL DEFAULT now(),
    expires_at   timestamptz NOT NULL,
    revoked_at   timestamptz,
    last_used_at timestamptz,
    uses         integer     NOT NULL DEFAULT 0
);

-- Who did what, for the owner to review. No IP addresses or user agents are kept.
-- actor: 'owner', 'guest:<invite id>' or 'anonymous'. Only the newest 5000 rows are kept.
CREATE TABLE audit_log (
    id     bigserial PRIMARY KEY,
    at     timestamptz NOT NULL DEFAULT now(),
    actor  text        NOT NULL,
    action text        NOT NULL,
    target text,
    ok     boolean     NOT NULL
);
CREATE INDEX audit_log_at ON audit_log (at DESC);

UPDATE app_meta SET value = '0.2.0', updated_at = now() WHERE key = 'installed_version';
