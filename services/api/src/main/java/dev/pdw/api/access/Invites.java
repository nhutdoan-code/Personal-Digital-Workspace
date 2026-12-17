package dev.pdw.api.access;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

/** Guest invites (v0.2.0): Postgres in production, a list in tests. */
public interface Invites {

    record Scope(String id, String name) {}

    record Invite(long id, String label, List<Scope> projects, Instant createdAt, Instant expiresAt, Instant revokedAt, Instant lastUsedAt, int uses, String email, String person) {
        /** The collaborator's fixed name once they have entered, else the owner's label. */
        public String displayName() { return person != null ? person : label; }
        public boolean activeAt(Instant now) { return revokedAt == null && now.isBefore(expiresAt); }
        public boolean allows(String projectId) { return projects.stream().anyMatch(p -> p.id().equals(projectId)); }
    }

    long create(String label, String email, String keyHash, List<Scope> projects, Instant expiresAt);

    Optional<Invite> byKeyHash(String keyHash);

    Optional<Invite> byId(long id);

    List<Invite> all();

    /** Returns false if it was already revoked or does not exist. */
    boolean revoke(long id);

    void used(long id);

    /** Fixes the person's name on first entry; later calls change nothing. */
    void setPerson(long id, String person);
}
