-- v0.4.0 Studio code and one-key-one-person.

-- v0.4.0 One key = one person. The name typed at the first entry is kept on the invite and used
-- for every later entry, so the log never shows one key under several names.
ALTER TABLE guest_invite ADD COLUMN person text CHECK (person IS NULL OR length(person) <= 60);

-- v0.4.0 Studio code. The git repository itself is a bare clone on disk (PDW_REPOS_DIR); Postgres holds
-- which repo a project uses, the unsaved edits (drafts) per branch, and who took part in them.
CREATE TABLE code_repo (
    project_id     text PRIMARY KEY REFERENCES project(id) ON DELETE CASCADE,
    url            text NOT NULL,
    default_branch text NOT NULL,
    connected_at   timestamptz NOT NULL DEFAULT now(),
    fetched_at     timestamptz,
    last_error     text
);

-- branch made for a task ("task/<id>-<slug>"); a branch without a row is a plain repo branch
CREATE TABLE code_branch (
    project_id text NOT NULL REFERENCES project(id) ON DELETE CASCADE,
    branch     text NOT NULL,
    task_id    text,
    created_by text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (project_id, branch)
);

-- an edit not yet committed: content NULL = file deleted; base_blob = the blob it started from (conflict check)
CREATE TABLE code_draft (
    project_id      text NOT NULL REFERENCES project(id) ON DELETE CASCADE,
    branch          text NOT NULL,
    path            text NOT NULL CHECK (length(path) <= 400),
    content         text,
    base_blob       text,
    updated_at      timestamptz NOT NULL DEFAULT now(),
    updated_by      text NOT NULL,
    updated_by_name text,
    PRIMARY KEY (project_id, branch, path)
);

-- everyone who changed something on a branch since its last commit: the commit credits them all
CREATE TABLE code_contrib (
    project_id text NOT NULL REFERENCES project(id) ON DELETE CASCADE,
    branch     text NOT NULL,
    actor      text NOT NULL,
    name       text NOT NULL,
    email      text,
    PRIMARY KEY (project_id, branch, actor)
);

UPDATE app_meta SET value = '0.4.0', updated_at = now() WHERE key = 'installed_version';
