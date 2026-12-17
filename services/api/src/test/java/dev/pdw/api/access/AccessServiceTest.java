package dev.pdw.api.access;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import jakarta.servlet.http.Cookie;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import dev.pdw.api.auth.AuthController;
import dev.pdw.api.auth.AuthFilter;
import dev.pdw.api.auth.AuthService;
import dev.pdw.api.auth.OwnerSecrets;
import dev.pdw.api.auth.Sessions;
import dev.pdw.api.auth.Throttle;

class AccessServiceTest {

    static class Clk extends Clock {
        Instant now = Instant.parse("2026-12-17T08:00:00Z");
        public ZoneOffset getZone() { return ZoneOffset.UTC; }
        public Clock withZone(ZoneId z) { return this; }
        public Instant instant() { return now; }
    }

    static class MemInvites implements Invites {
        record Row(Invite inv, String hash) {}
        final List<Row> rows = new ArrayList<>();
        final Clk clock;
        MemInvites(Clk c) { clock = c; }
        public long create(String label, String email, String keyHash, List<Scope> projects, Instant expiresAt) {
            long id = rows.size() + 1;
            rows.add(new Row(new Invite(id, label, projects, clock.now, expiresAt, null, null, 0, email, null), keyHash));
            return id;
        }
        public Optional<Invite> byKeyHash(String h) { return rows.stream().filter(r -> r.hash().equals(h)).map(Row::inv).findFirst(); }
        public Optional<Invite> byId(long id) { return rows.stream().filter(r -> r.inv().id() == id).map(Row::inv).findFirst(); }
        public List<Invite> all() { return rows.stream().map(Row::inv).toList(); }
        public boolean revoke(long id) {
            for (int i = 0; i < rows.size(); i++) {
                var r = rows.get(i);
                if (r.inv().id() == id && r.inv().revokedAt() == null) {
                    var v = r.inv();
                    rows.set(i, new Row(new Invite(v.id(), v.label(), v.projects(), v.createdAt(), v.expiresAt(), clock.now, v.lastUsedAt(), v.uses(), v.email(), v.person()), r.hash()));
                    return true;
                }
            }
            return false;
        }
        public void used(long id) {}
        public void setPerson(long id, String person) {
            for (int i = 0; i < rows.size(); i++) {
                var r = rows.get(i); var v = r.inv();
                if (v.id() == id && v.person() == null) rows.set(i, new Row(new Invite(v.id(), v.label(), v.projects(), v.createdAt(), v.expiresAt(), v.revokedAt(), v.lastUsedAt(), v.uses(), v.email(), person), r.hash()));
            }
        }
    }

    static class MemAudit implements Audit {
        final List<Entry> rows = new ArrayList<>();
        public void log(String actor, String name, String project, String action, String target, boolean ok) { rows.add(new Entry(rows.size() + 1, Instant.now(), actor, name, project, action, target, ok)); }
        public List<Entry> find(Query q) { return rows.reversed().stream().limit(q.limit()).toList(); }
    }

    static class NoSecrets implements OwnerSecrets {
        public Optional<String> passwordHash() { return Optional.empty(); }
        public void replace(String h, List<String> c) {}
        public List<StoredCode> unusedCodes() { return List.of(); }
        public boolean markUsed(long id) { return false; }
    }

    Clk clock;
    Sessions sessions;
    MemAudit audit;
    AccessService access;
    AuthFilter filter;
    final List<Invites.Scope> zenith = List.of(new Invites.Scope("zenith-books", "Zenith Books"));

    @BeforeEach
    void setUp() {
        clock = new Clk();
        sessions = new Sessions(clock, Duration.ofMinutes(30), Duration.ofHours(12));
        audit = new MemAudit();
        access = new AccessService(new MemInvites(clock), sessions, new Throttle(clock), audit, clock);
        filter = new AuthFilter(new AuthService(new NoSecrets(), sessions, new Throttle(clock), audit), audit);
    }

    MockHttpServletResponse call(String path, String token) throws Exception {
        var req = new MockHttpServletRequest("GET", path);
        if (token != null) req.setCookies(new Cookie(AuthController.COOKIE, token));
        var res = new MockHttpServletResponse();
        filter.doFilter(req, res, new MockFilterChain());
        return res;
    }

    @Test
    void keyIsShownOnceAndAcceptedInAnyCase() {
        var c = access.create("Thầy hướng dẫn", zenith, 7);
        assertThat(c.key()).matches("PDWG(-[0-9A-Z]{5}){4}");
        assertThat(AccessService.looksLikeKey(c.key().toLowerCase().replace("-", " "))).isTrue();
        assertThat(access.enter(c.key().toLowerCase(), "Minh")).isInstanceOf(AccessService.EnterResult.Ok.class);
        assertThat(AccessService.looksLikeKey("correct horse battery")).isFalse();
    }

    @Test
    void oneKeyIsOnePersonNameAskedOnlyOnFirstEntry() {
        var c = access.create("Bạn nhóm", zenith, 7);
        assertThat(access.enter(c.key(), null)).isInstanceOf(AccessService.EnterResult.NameRequired.class);
        assertThat(access.enter(c.key(), "Trần Minh")).isInstanceOf(AccessService.EnterResult.Ok.class);
        assertThat(access.enter(c.key(), null)).isInstanceOf(AccessService.EnterResult.Ok.class);
        assertThat(access.enter(c.key(), "Tên Khác")).isInstanceOf(AccessService.EnterResult.Ok.class);
        assertThat(access.list().getFirst().person()).isEqualTo("Trần Minh");
    }

    @Test
    void validatesInput() {
        assertThatThrownBy(() -> access.create(" ", zenith, 7)).hasMessage("label");
        assertThatThrownBy(() -> access.create("x", zenith, 0)).hasMessage("days");
        assertThatThrownBy(() -> access.create("x", zenith, 91)).hasMessage("days");
        assertThatThrownBy(() -> access.create("x", List.of(), 7)).hasMessage("projects");
        // v0.3.0: a collaborator invite covers exactly one project
        assertThatThrownBy(() -> access.create("x", List.of(new Invites.Scope("a", "A"), new Invites.Scope("b", "B")), 7)).hasMessage("projects");
        assertThat(AccessService.cleanName("  Trần   Minh \n")).isEqualTo("Trần Minh");
        // v0.3.1: optional email for commit credit
        assertThatThrownBy(() -> access.create("x", "khong-phai-email", zenith, 7)).hasMessage("email");
        assertThat(access.create("x", " Minh@Example.com ", zenith, 7).invite().email()).isEqualTo("minh@example.com");
        assertThat(access.create("x", "  ", zenith, 7).invite().email()).isNull();
        assertThat(AccessService.cleanName("x")).isNull();
    }

    @Test
    void collaboratorReachesOnlyCollabRoutesAndTheirProject() throws Exception {
        var c = access.create("Nhà tuyển dụng", zenith, 7);
        String token = ((AccessService.EnterResult.Ok) access.enter(c.key(), "Minh")).token();
        assertThat(call("/api/collab/me", token).getStatus()).isEqualTo(200);
        assertThat(call("/api/auth/ping", token).getStatus()).isEqualTo(200);
        assertThat(call("/api/news", token).getStatus()).isEqualTo(403);
        assertThat(call("/api/access/invites", token).getStatus()).isEqualTo(403);
        var s = sessions.peek(token).orElseThrow();
        assertThat(access.inviteFor(s).orElseThrow().allows("zenith-books")).isTrue();
        assertThat(access.inviteFor(s).orElseThrow().allows("phonenest")).isFalse();
        assertThat(call("/api/projects/zenith-books", token).getStatus()).isEqualTo(200); // ProjectService then checks the project
        assertThat(audit.rows).anyMatch(e -> e.action().equals("access.denied") && e.target().contains("/api/news") && "Minh".equals(e.name()));
        assertThat(audit.rows).anyMatch(e -> e.action().equals("collab.enter") && e.ok() && "zenith-books".equals(e.project()));
    }

    @Test
    void revokeEndsOpenSessionsAndRefusesTheKey() throws Exception {
        var c = access.create("x", zenith, 7);
        String token = ((AccessService.EnterResult.Ok) access.enter(c.key(), "Minh")).token();
        assertThat(access.revoke(c.invite().id())).isTrue();
        assertThat(call("/api/collab/me", token).getStatus()).isEqualTo(401);
        assertThat(access.enter(c.key(), "Minh")).isInstanceOf(AccessService.EnterResult.Wrong.class);
        assertThat(access.revoke(c.invite().id())).isFalse();
    }

    @Test
    void sessionNeverOutlivesTheInvite() {
        // generous idle/absolute limits, so only the invite's expiry can end the session
        sessions = new Sessions(clock, Duration.ofDays(3), Duration.ofDays(3));
        access = new AccessService(new MemInvites(clock), sessions, new Throttle(clock), audit, clock);
        var c = access.create("x", zenith, 1);
        String token = ((AccessService.EnterResult.Ok) access.enter(c.key(), "Minh")).token();
        clock.now = clock.now.plus(Duration.ofHours(23).plusMinutes(50));
        assertThat(sessions.touch(token)).isPresent();
        clock.now = clock.now.plus(Duration.ofMinutes(20));
        assertThat(sessions.touch(token)).isEmpty();
        assertThat(access.enter(c.key(), "Minh")).isInstanceOf(AccessService.EnterResult.Wrong.class);
    }

    @Test
    void wrongKeysAreThrottledAndAudited() {
        for (int i = 0; i < Throttle.FREE; i++) access.enter("PDWG-00000-00000-00000-00000", "Minh");
        assertThat(access.enter("PDWG-00000-00000-00000-00000", "Minh")).isInstanceOf(AccessService.EnterResult.Throttled.class);
        assertThat(audit.rows).filteredOn(e -> !e.ok()).hasSize(Throttle.FREE);
    }

    @Test
    void ownerSessionsPassEverywhere() throws Exception {
        String owner = sessions.open(false);
        assertThat(call("/api/access/invites", owner).getStatus()).isEqualTo(200);
        assertThat(call("/api/collab/me", owner).getStatus()).isEqualTo(200);
    }
}
