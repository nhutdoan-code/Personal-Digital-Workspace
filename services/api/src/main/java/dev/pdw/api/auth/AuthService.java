package dev.pdw.api.auth;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import dev.pdw.api.access.Audit;

/** Unlock, lock and password changes for the workspace owner. */
public class AuthService {

    public sealed interface UnlockResult {
        record Ok(String token, boolean recovery) implements UnlockResult {}
        record Wrong(int remaining, long retryAfter) implements UnlockResult {}
        record Throttled(long retryAfter) implements UnlockResult {}
        record NotConfigured() implements UnlockResult {}
    }

    public sealed interface ChangeResult {
        record Ok(List<String> recoveryCodes) implements ChangeResult {}
        record Rejected(String reason) implements ChangeResult {}
    }

    private final OwnerSecrets secrets;
    private final Sessions sessions;
    private final Throttle throttle;
    private final Audit audit;

    public AuthService(OwnerSecrets secrets, Sessions sessions, Throttle throttle) {
        this(secrets, sessions, throttle, Audit.NONE);
    }

    public AuthService(OwnerSecrets secrets, Sessions sessions, Throttle throttle, Audit audit) {
        this.secrets = secrets;
        this.sessions = sessions;
        this.throttle = throttle;
        this.audit = audit;
    }

    public boolean configured() {
        return secrets.passwordHash().isPresent();
    }

    /** The one input field accepts either the password or a recovery code. */
    public UnlockResult unlock(String secret) {
        long wait = throttle.waitSeconds();
        if (wait > 0) return new UnlockResult.Throttled(wait);
        Optional<String> hash = secrets.passwordHash();
        String input = secret == null ? "" : secret;
        boolean ok = Passwords.matches(input, hash.orElse(null));
        if (hash.isEmpty()) return new UnlockResult.NotConfigured();
        if (ok) {
            throttle.success();
            audit.record("owner", "owner.unlock", "password", true);
            return new UnlockResult.Ok(sessions.open(false), false);
        }
        String code = Passwords.normalizeCode(input);
        if (code != null) {
            String h = Passwords.sha256(code);
            for (var c : secrets.unusedCodes()) {
                if (Passwords.constantEquals(c.hash(), h) && secrets.markUsed(c.id())) {
                    throttle.success();
                    audit.record("owner", "owner.unlock", "recovery code", true);
                    return new UnlockResult.Ok(sessions.open(true), true);
                }
            }
        }
        throttle.failure();
        audit.record("anonymous", "owner.unlock", null, false);
        return new UnlockResult.Wrong(throttle.remaining(), throttle.waitSeconds());
    }

    /**
     * Changes the password and issues fresh recovery codes (shown once). A session opened with a
     * recovery code may skip the current password; a normal session must confirm it.
     */
    public ChangeResult changePassword(String token, String current, String next) {
        var s = sessions.touch(token);
        if (s.isEmpty() || !s.get().owner()) return new ChangeResult.Rejected("locked");
        if (next == null || next.length() < Passwords.MIN_LENGTH) return new ChangeResult.Rejected("too_short");
        if (next.length() > 256) return new ChangeResult.Rejected("too_long");
        if (!s.get().recovery()) {
            if (!Passwords.matches(current == null ? "" : current, secrets.passwordHash().orElse(null))) return new ChangeResult.Rejected("wrong_current");
        }
        List<String> codes = setPassword(next);
        sessions.clearRecovery(token);
        audit.record("owner", "owner.password", null, true);
        return new ChangeResult.Ok(codes);
    }

    /** Used by the command line too. Returns the plain recovery codes; only their hashes are stored. */
    public List<String> setPassword(String next) {
        List<String> codes = Passwords.newRecoveryCodes();
        var hashes = new ArrayList<String>();
        for (String c : codes) hashes.add(Passwords.sha256(Passwords.normalizeCode(c)));
        secrets.replace(Passwords.hash(next), hashes);
        return codes;
    }

    public Optional<Sessions.Session> session(String token) {
        return sessions.touch(token);
    }

    public Optional<Sessions.Session> peek(String token) {
        return sessions.peek(token);
    }

    public void lock(String token) {
        sessions.peek(token).ifPresent(s -> audit.log(s.actor(), s.name(), null, "lock", null, true));
        sessions.close(token);
    }
}
