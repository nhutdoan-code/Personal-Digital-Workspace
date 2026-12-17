package dev.pdw.api.auth;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Unlocked sessions, kept in memory: one owner (and, since v0.2.0, invited guests), one API instance. Restarting the API locks the
 * workspace again, which is acceptable. Only SHA-256 of the cookie token is stored.
 * A session ends after `idle` without requests or `absolute` after unlocking, whichever comes first.
 */
public class Sessions {

    public enum Role { OWNER, GUEST }

    /**
     * guestId is the invite that opened a collaborator session (Role.GUEST, kept for compatibility);
     * hardEnd caps it at the invite's expiry; name is what the collaborator typed at the entry (v0.3.0).
     */
    public record Session(Instant created, Instant lastSeen, boolean recovery, Role role, Long guestId, Instant hardEnd, String name) {
        public Session(Instant created, Instant lastSeen, boolean recovery) { this(created, lastSeen, recovery, Role.OWNER, null, null, null); }
        public boolean owner() { return role == Role.OWNER; }
        /** Audit actor id: "owner" or "collab:<invite id>". */
        public String actor() { return owner() ? "owner" : "collab:" + guestId; }
        Session seen(Instant now) { return new Session(created, now, recovery, role, guestId, hardEnd, name); }
    }

    private final Map<String, Session> byHash = new ConcurrentHashMap<>();
    private final Clock clock;
    private final Duration idle;
    private final Duration absolute;

    public Sessions(Clock clock, Duration idle, Duration absolute) {
        this.clock = clock;
        this.idle = idle;
        this.absolute = absolute;
    }

    public String open(boolean recovery) {
        String token = Passwords.newToken();
        Instant now = clock.instant();
        byHash.put(Passwords.sha256(token), new Session(now, now, recovery));
        return token;
    }

    /** A collaborator session for one invite; it never outlives the invite. */
    public String openGuest(long inviteId, Instant inviteExpires, String name) {
        String token = Passwords.newToken();
        Instant now = clock.instant();
        byHash.put(Passwords.sha256(token), new Session(now, now, false, Role.GUEST, inviteId, inviteExpires, name));
        return token;
    }

    /** Ends every session opened with this invite (on revoke). */
    public void closeGuest(long inviteId) {
        byHash.values().removeIf(s -> s.guestId() != null && s.guestId() == inviteId);
    }

    private boolean expired(Session s, Instant now) {
        return now.isAfter(s.lastSeen().plus(idle)) || now.isAfter(s.created().plus(absolute)) || (s.hardEnd() != null && now.isAfter(s.hardEnd()));
    }

    /** Looks the session up and, if still valid, slides its idle window. */
    public Optional<Session> touch(String token) {
        if (token == null || token.isBlank()) return Optional.empty();
        String key = Passwords.sha256(token);
        Session s = byHash.get(key);
        if (s == null) return Optional.empty();
        Instant now = clock.instant();
        if (expired(s, now)) {
            byHash.remove(key);
            return Optional.empty();
        }
        Session next = s.seen(now);
        byHash.put(key, next);
        return Optional.of(next);
    }

    /** Looks the session up without sliding its idle window (for passive status polling). */
    public Optional<Session> peek(String token) {
        if (token == null || token.isBlank()) return Optional.empty();
        Session s = byHash.get(Passwords.sha256(token));
        if (s == null) return Optional.empty();
        if (expired(s, clock.instant())) return Optional.empty();
        return Optional.of(s);
    }

    public void close(String token) {
        if (token != null) byHash.remove(Passwords.sha256(token));
    }

    public void closeAll() {
        byHash.clear();
    }

    /** After a password change the recovery flag is cleared on the session that made it. */
    public void clearRecovery(String token) {
        byHash.computeIfPresent(Passwords.sha256(token), (k, s) -> new Session(s.created(), s.lastSeen(), false, s.role(), s.guestId(), s.hardEnd(), s.name()));
    }

    public Duration idle() {
        return idle;
    }

    public Duration absolute() {
        return absolute;
    }
}
