package dev.pdw.api.access;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;

import dev.pdw.api.auth.Passwords;
import dev.pdw.api.auth.Sessions;
import dev.pdw.api.auth.Throttle;

/**
 * Collaborators (v0.3.0, built on the v0.2.0 guest invites). The owner invites someone into exactly
 * one project with a key, until it expires or is revoked. At the collaborator entry of the unlock
 * page they type the key and their name; the name goes into every audit row they cause.
 * Key format: PDWG-XXXXX-XXXXX-XXXXX-XXXXX (100 random bits, Crockford base32).
 */
public class AccessService {

    public static final int MAX_DAYS = 90, MAX_PROJECTS = 1;

    public record Created(Invites.Invite invite, String key) {}

    public sealed interface EnterResult {
        record Ok(String token, Invites.Invite invite) implements EnterResult {}
        record Wrong(int remaining, long retryAfter) implements EnterResult {}
        record Throttled(long retryAfter) implements EnterResult {}
        /** Right key, first entry, no name typed yet. */
        record NameRequired() implements EnterResult {}
    }

    private final Invites invites;
    private final Sessions sessions;
    private final Throttle throttle;
    private final Audit audit;
    private final Clock clock;

    public AccessService(Invites invites, Sessions sessions, Throttle guestThrottle, Audit audit, Clock clock) {
        this.invites = invites;
        this.sessions = sessions;
        this.throttle = guestThrottle;
        this.audit = audit;
        this.clock = clock;
    }

    /** True when the text has the shape of a guest key (so the unlock field can route it here). */
    public static boolean looksLikeKey(String input) {
        return normalize(input) != null;
    }

    static String normalize(String input) {
        if (input == null) return null;
        String s = input.toUpperCase().replace(" ", "").replace("-", "");
        if (!s.startsWith("PDWG") || s.length() != 24) return null;
        String code = s.substring(4);
        String a = Passwords.normalizeCode(code.substring(0, 15)), b = Passwords.normalizeCode(code.substring(5, 20));
        return a == null || b == null ? null : "PDWG" + a.substring(0, 5) + b;
    }

    public Created create(String label, List<Invites.Scope> projects, int days) {
        return create(label, null, projects, days);
    }

    private static final java.util.regex.Pattern EMAIL = java.util.regex.Pattern.compile("^[^\\s@<>]{1,64}@[^\\s@<>]+\\.[^\\s@<>]{2,}$");

    /** {@code email} is optional: it lets a later git commit credit the person (Co-authored-by). */
    public Created create(String label, String email, List<Invites.Scope> projects, int days) {
        String l = label == null ? "" : label.strip();
        if (l.isEmpty() || l.length() > 80) throw new IllegalArgumentException("label");
        String e = email == null || email.isBlank() ? null : email.strip().toLowerCase(java.util.Locale.ROOT);
        if (e != null && (e.length() > 254 || !EMAIL.matcher(e).matches())) throw new IllegalArgumentException("email");
        if (days < 1 || days > MAX_DAYS) throw new IllegalArgumentException("days");
        var clean = new ArrayList<Invites.Scope>();
        var seen = new LinkedHashSet<String>();
        for (var p : projects == null ? List.<Invites.Scope>of() : projects) {
            if (p == null || p.id() == null || p.id().isBlank() || p.id().length() > 80 || !seen.add(p.id())) continue;
            String name = p.name() == null || p.name().isBlank() ? p.id() : p.name().strip();
            clean.add(new Invites.Scope(p.id(), name.length() > 120 ? name.substring(0, 120) : name));
        }
        if (clean.size() != MAX_PROJECTS) throw new IllegalArgumentException("projects");
        String key = "PDWG-" + Passwords.newRecoveryCode() + "-" + Passwords.newRecoveryCode().substring(0, 5);
        Instant expires = clock.instant().plus(Duration.ofDays(days));
        long id = invites.create(l, e, Passwords.sha256(normalize(key)), List.copyOf(clean), expires);
        audit.record("owner", "invite.create", "#" + id + " " + l, true);
        return new Created(invites.byId(id).orElseThrow(), key);
    }

    public boolean revoke(long id) {
        boolean ok = invites.revoke(id);
        sessions.closeGuest(id);
        audit.record("owner", "invite.revoke", "#" + id, ok);
        return ok;
    }

    public List<Invites.Invite> list() {
        return invites.all();
    }

    /** Cleans the name typed at the entry: 2–60 characters, single spaces, no control characters. */
    public static String cleanName(String name) {
        if (name == null) return null;
        String n = name.replaceAll("\\p{Cntrl}", " ").replaceAll("\\s+", " ").strip();
        return n.length() < 2 || n.length() > 60 ? null : n;
    }

    /**
     * Exchanges a collaborator key for a session. The name is needed only on the key's first entry and is
     * then fixed on the invite (v0.4.0): one key is one person, whatever is typed later.
     * Wrong keys are throttled separately from the owner's password.
     */
    public EnterResult enter(String key, String typedName) {
        long wait = throttle.waitSeconds();
        if (wait > 0) return new EnterResult.Throttled(wait);
        String n = normalize(key);
        Optional<Invites.Invite> inv = n == null ? Optional.empty() : invites.byKeyHash(Passwords.sha256(n));
        Instant now = clock.instant();
        if (inv.isPresent() && inv.get().activeAt(now)) {
            throttle.success();
            String name = inv.get().person();
            if (name == null) {
                if (typedName == null) return new EnterResult.NameRequired();
                invites.setPerson(inv.get().id(), typedName);
                name = invites.byId(inv.get().id()).map(Invites.Invite::person).orElse(typedName);
            }
            invites.used(inv.get().id());
            String project = inv.get().projects().getFirst().id();
            audit.log("collab:" + inv.get().id(), name, project, "collab.enter", "invite \"" + inv.get().label() + "\"", true);
            return new EnterResult.Ok(sessions.openGuest(inv.get().id(), inv.get().expiresAt(), name), inv.get());
        }
        throttle.failure();
        audit.log(inv.map(i -> "collab:" + i.id()).orElse("anonymous"), inv.map(Invites.Invite::person).orElse(typedName), null, "collab.enter", inv.isPresent() ? (inv.get().revokedAt() != null ? "revoked" : "expired") : "unknown key", false);
        return new EnterResult.Wrong(throttle.remaining(), throttle.waitSeconds());
    }

    /** The live invite behind a guest session, or empty if it has been revoked or has expired since. */
    public Optional<Invites.Invite> inviteFor(Sessions.Session s) {
        if (s == null || s.owner() || s.guestId() == null) return Optional.empty();
        return invites.byId(s.guestId()).filter(i -> i.activeAt(clock.instant()));
    }

    public void denied(Sessions.Session s, String project, String what) {
        audit.log(s == null ? "anonymous" : s.actor(), s == null ? null : s.name(), project, "access.denied", what, false);
    }

    public List<Audit.Entry> audit(Audit.Query q) {
        return audit.find(q);
    }
}
