package dev.pdw.api.auth;

import java.util.List;
import java.util.Optional;

/** Where the owner's password hash and recovery codes live (Postgres in production, a map in tests). */
public interface OwnerSecrets {

    record StoredCode(long id, String hash) {}

    Optional<String> passwordHash();

    /** Replaces the password and all recovery codes in one step. */
    void replace(String passwordHash, List<String> codeHashes);

    List<StoredCode> unusedCodes();

    /** Marks a code used. Returns false if another request used it first. */
    boolean markUsed(long id);
}
