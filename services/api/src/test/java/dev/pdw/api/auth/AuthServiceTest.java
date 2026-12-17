package dev.pdw.api.auth;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class AuthServiceTest {

    static class MemorySecrets implements OwnerSecrets {
        String hash;
        final List<long[]> used = new ArrayList<>();
        final List<StoredCode> codes = new ArrayList<>();
        public Optional<String> passwordHash() { return Optional.ofNullable(hash); }
        public void replace(String h, List<String> c) { hash = h; codes.clear(); long i = 1; for (String x : c) codes.add(new StoredCode(i++, x)); }
        public List<StoredCode> unusedCodes() { return codes.stream().filter(c -> used.stream().noneMatch(u -> u[0] == c.id())).toList(); }
        public boolean markUsed(long id) { if (used.stream().anyMatch(u -> u[0] == id)) return false; used.add(new long[] { id }); return true; }
    }

    static class MutableClock extends Clock {
        Instant now = Instant.parse("2026-12-13T12:00:00Z");
        public ZoneOffset getZone() { return ZoneOffset.UTC; }
        public Clock withZone(java.time.ZoneId z) { return this; }
        public Instant instant() { return now; }
        void advance(Duration d) { now = now.plus(d); }
    }

    MemorySecrets secrets;
    MutableClock clock;
    Sessions sessions;
    AuthService auth;

    @BeforeEach
    void setUp() {
        secrets = new MemorySecrets();
        clock = new MutableClock();
        sessions = new Sessions(clock, Duration.ofMinutes(30), Duration.ofHours(12));
        auth = new AuthService(secrets, sessions, new Throttle(clock));
    }

    @Test
    void notConfiguredUntilPasswordSet() {
        assertThat(auth.configured()).isFalse();
        assertThat(auth.unlock("anything")).isInstanceOf(AuthService.UnlockResult.NotConfigured.class);
        auth.setPassword("correct horse battery");
        assertThat(auth.configured()).isTrue();
    }

    @Test
    void correctPasswordOpensSession() {
        auth.setPassword("correct horse battery");
        var r = auth.unlock("correct horse battery");
        assertThat(r).isInstanceOf(AuthService.UnlockResult.Ok.class);
        var ok = (AuthService.UnlockResult.Ok) r;
        assertThat(ok.recovery()).isFalse();
        assertThat(auth.session(ok.token())).isPresent();
        auth.lock(ok.token());
        assertThat(auth.session(ok.token())).isEmpty();
    }

    @Test
    void wrongPasswordCountsDownThenThrottles() {
        auth.setPassword("correct horse battery");
        for (int i = 4; i >= 1; i--) {
            var w = (AuthService.UnlockResult.Wrong) auth.unlock("nope");
            assertThat(w.remaining()).isEqualTo(i);
        }
        var last = (AuthService.UnlockResult.Wrong) auth.unlock("nope");
        assertThat(last.remaining()).isZero();
        assertThat(last.retryAfter()).isEqualTo(30);
        // even the right password waits while locked out
        assertThat(auth.unlock("correct horse battery")).isInstanceOf(AuthService.UnlockResult.Throttled.class);
        clock.advance(Duration.ofSeconds(31));
        assertThat(auth.unlock("nope")).isInstanceOfSatisfying(AuthService.UnlockResult.Wrong.class, w -> assertThat(w.retryAfter()).isEqualTo(60));
        clock.advance(Duration.ofSeconds(61));
        assertThat(auth.unlock("correct horse battery")).isInstanceOf(AuthService.UnlockResult.Ok.class);
    }

    @Test
    void recoveryCodeWorksOnceAndForcesPasswordChange() {
        List<String> codes = auth.setPassword("correct horse battery");
        assertThat(codes).hasSize(10).allMatch(c -> c.matches("[0-9A-Z]{5}-[0-9A-Z]{5}-[0-9A-Z]{5}"));
        String code = codes.get(3);
        var r = auth.unlock(code.toLowerCase().replace("-", " "));
        assertThat(r).isInstanceOfSatisfying(AuthService.UnlockResult.Ok.class, ok -> assertThat(ok.recovery()).isTrue());
        assertThat(auth.unlock(code)).isInstanceOf(AuthService.UnlockResult.Wrong.class);

        String token = ((AuthService.UnlockResult.Ok) r).token();
        var change = auth.changePassword(token, null, "a brand new password");
        assertThat(change).isInstanceOfSatisfying(AuthService.ChangeResult.Ok.class, ok -> assertThat(ok.recoveryCodes()).hasSize(10));
        assertThat(auth.session(token).orElseThrow().recovery()).isFalse();
        assertThat(auth.unlock("a brand new password")).isInstanceOf(AuthService.UnlockResult.Ok.class);
        assertThat(auth.unlock(codes.get(0))).isInstanceOf(AuthService.UnlockResult.Wrong.class); // old codes are gone
    }

    @Test
    void normalSessionNeedsCurrentPasswordToChange() {
        auth.setPassword("correct horse battery");
        String token = ((AuthService.UnlockResult.Ok) auth.unlock("correct horse battery")).token();
        assertThat(auth.changePassword(token, "wrong", "another long password")).isEqualTo(new AuthService.ChangeResult.Rejected("wrong_current"));
        assertThat(auth.changePassword(token, "correct horse battery", "short")).isEqualTo(new AuthService.ChangeResult.Rejected("too_short"));
        assertThat(auth.changePassword(token, "correct horse battery", "another long password")).isInstanceOf(AuthService.ChangeResult.Ok.class);
        assertThat(auth.changePassword("not-a-session", null, "another long password")).isEqualTo(new AuthService.ChangeResult.Rejected("locked"));
    }

    @Test
    void sessionExpiresWhenIdleOrTooOld() {
        auth.setPassword("correct horse battery");
        String token = ((AuthService.UnlockResult.Ok) auth.unlock("correct horse battery")).token();
        clock.advance(Duration.ofMinutes(29));
        assertThat(auth.session(token)).isPresent();
        assertThat(auth.peek(token)).isPresent();
        clock.advance(Duration.ofMinutes(20));
        assertThat(auth.peek(token)).isPresent(); // peeking does not slide the window
        clock.advance(Duration.ofMinutes(9));
        assertThat(auth.session(token)).isPresent(); // sliding window
        clock.advance(Duration.ofMinutes(31));
        assertThat(auth.session(token)).isEmpty();

        String t2 = ((AuthService.UnlockResult.Ok) auth.unlock("correct horse battery")).token();
        for (int i = 0; i < 25; i++) clock.advance(Duration.ofMinutes(29));
        auth.session(t2);
        assertThat(auth.session(t2)).isEmpty(); // over 12 h even with activity
    }

    @Test
    void peekDoesNotKeepSessionAlive() {
        auth.setPassword("correct horse battery");
        String token = ((AuthService.UnlockResult.Ok) auth.unlock("correct horse battery")).token();
        clock.advance(Duration.ofMinutes(20));
        assertThat(auth.peek(token)).isPresent();
        clock.advance(Duration.ofMinutes(11));
        assertThat(auth.peek(token)).isEmpty();
    }

    @Test
    void codesNormalize() {
        assertThat(Passwords.normalizeCode("abcde-fghjk-mnpqr")).isEqualTo("ABCDEFGHJKMNPQR");
        assertThat(Passwords.normalizeCode("o0iL1 22222 33333")).isEqualTo("001112222233333");
        assertThat(Passwords.normalizeCode("too short")).isNull();
        assertThat(Passwords.normalizeCode("correct horse battery")).isNull();
    }
}
