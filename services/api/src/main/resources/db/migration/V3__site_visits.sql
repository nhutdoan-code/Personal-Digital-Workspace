-- v0.1.13: public visit counter shown in the footer. Only a running total is stored: no IP, no
-- user agent, no per-visitor rows. "Viewing now" lives in memory in the API (sessions seen in the last 45 s).
CREATE TABLE site_stats (
    id           smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    total_visits bigint      NOT NULL DEFAULT 0,
    updated_at   timestamptz NOT NULL DEFAULT now()
);
INSERT INTO site_stats (id, total_visits) VALUES (1, 0);

UPDATE app_meta SET value = '0.1.13', updated_at = now() WHERE key = 'installed_version';
