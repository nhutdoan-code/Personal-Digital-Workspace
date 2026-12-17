-- v0.3.1 Optional collaborator email on an invite.
-- Used later (v0.3.4) for "Co-authored-by" lines so GitHub credits each person in a commit.
-- Only the owner sees it (the /api/access endpoints are owner-only); collaborators never do.
ALTER TABLE guest_invite ADD COLUMN email text CHECK (email IS NULL OR length(email) <= 254);

UPDATE app_meta SET value = '0.3.1', updated_at = now() WHERE key = 'installed_version';
