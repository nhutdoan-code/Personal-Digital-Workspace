-- v0.3.0 Projects on the server + collaborators on one project.
-- Until now the workspace kept projects in the browser (localStorage). From v0.3.0 the server holds
-- them; the browser imports its copy once (and downloads a backup first).

-- The project document: everything the workspace edits except tasks (name, summary, case study, docs…).
-- visibility is copied out of data so the public site can list public projects without parsing JSON.
CREATE TABLE project (
    id         text        PRIMARY KEY CHECK (id ~ '^[a-z0-9][a-z0-9-]{0,79}$'),
    data       jsonb       NOT NULL,
    visibility text        NOT NULL DEFAULT 'private' CHECK (visibility IN ('public', 'draft', 'private')),
    position   integer     NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- assignee: NULL (nobody), 'owner' or 'collab:<invite id>'; assignee_name is shown next to it.
CREATE TABLE project_task (
    id            text        NOT NULL CHECK (length(id) BETWEEN 1 AND 80),
    project_id    text        NOT NULL REFERENCES project (id) ON DELETE CASCADE,
    title         text        NOT NULL CHECK (length(title) BETWEEN 1 AND 300),
    status        text        NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'doing', 'done')),
    assignee      text,
    assignee_name text,
    created       date        NOT NULL DEFAULT current_date,
    created_by    text        NOT NULL DEFAULT 'owner',
    position      integer     NOT NULL DEFAULT 0,
    updated_at    timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (project_id, id)
);
CREATE INDEX project_task_project ON project_task (project_id, position);

CREATE TABLE project_comment (
    id          bigserial   PRIMARY KEY,
    project_id  text        NOT NULL REFERENCES project (id) ON DELETE CASCADE,
    task_id     text,
    author      text        NOT NULL,             -- 'owner' or 'collab:<invite id>'
    author_name text        NOT NULL,
    body        text        NOT NULL CHECK (length(body) BETWEEN 1 AND 4000),
    created_at  timestamptz NOT NULL DEFAULT now(),
    deleted_at  timestamptz                        -- soft delete: the audit log still points at it
);
CREATE INDEX project_comment_project ON project_comment (project_id, id DESC);

-- File bytes live on disk (PDW_FILES_DIR, a Docker volume), named by id; only metadata is here.
CREATE TABLE project_file (
    id          bigserial   PRIMARY KEY,
    project_id  text        NOT NULL REFERENCES project (id) ON DELETE CASCADE,
    name        text        NOT NULL CHECK (length(name) BETWEEN 1 AND 200),
    mime        text        NOT NULL,
    size        bigint      NOT NULL CHECK (size >= 0),
    sha256      char(64)    NOT NULL,
    author      text        NOT NULL,
    author_name text        NOT NULL,
    created_at  timestamptz NOT NULL DEFAULT now(),
    deleted_at  timestamptz
);
CREATE INDEX project_file_project ON project_file (project_id, id DESC);

-- Invites become collaborator invites: one project each, a name chosen by the owner (label).
-- v0.2.0 read-only guest invites could cover several projects; they are revoked, not converted.
UPDATE guest_invite SET revoked_at = now() WHERE revoked_at IS NULL;
ALTER TABLE guest_invite ADD COLUMN kind text NOT NULL DEFAULT 'collab';

-- Who did what, now with the collaborator's typed name and the project it concerned.
ALTER TABLE audit_log ADD COLUMN actor_name text, ADD COLUMN project_id text;
CREATE INDEX audit_log_actor ON audit_log (actor, id DESC);
CREATE INDEX audit_log_project ON audit_log (project_id, id DESC);

UPDATE app_meta SET value = '0.3.0', updated_at = now() WHERE key = 'installed_version';
