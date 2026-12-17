package dev.pdw.api.auth;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import dev.pdw.api.access.AccessService;

/**
 * Unlock page API (v0.1.5). No username: one owner, one password, recovery codes as the fallback.
 * The session lives in an HttpOnly, SameSite=Strict cookie scoped to /api.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    public static final String COOKIE = "pdw_session";

    public record UnlockRequest(String secret) {}
    /** v0.3.0 collaborator entry: key, the name to log their actions under, and their confirmation. */
    public record CollabRequest(String key, String name, Boolean confirm) {}
    public record PasswordRequest(String current, String next) {}

    private final AuthService auth;
    private final AccessService access;
    private final boolean secureCookie;

    public AuthController(AuthService auth, AccessService access, @Value("${pdw.auth.secure-cookie:false}") boolean secureCookie) {
        this.auth = auth;
        this.access = access;
        this.secureCookie = secureCookie;
    }

    static String token(HttpServletRequest req) {
        Cookie[] cs = req.getCookies();
        if (cs == null) return null;
        for (Cookie c : cs) if (COOKIE.equals(c.getName())) return c.getValue();
        return null;
    }

    @GetMapping("/status")
    public Map<String, Object> status(HttpServletRequest req) {
        // peek: polling the status must not count as activity, or the idle timeout would never fire
        var s = auth.peek(token(req));
        var body = new LinkedHashMap<String, Object>();
        body.put("configured", auth.configured());
        body.put("unlocked", s.isPresent());
        body.put("mustChangePassword", s.map(Sessions.Session::recovery).orElse(false));
        // collaborators are told so (and their session ends at once if the invite was revoked meanwhile)
        if (s.isPresent() && !s.get().owner()) {
            var inv = access.inviteFor(s.get());
            if (inv.isEmpty()) { auth.lock(token(req)); body.put("unlocked", false); }
            else { body.put("role", "collab"); body.put("project", inv.get().projects().getFirst().id()); }
        } else if (s.isPresent()) body.put("role", "owner");
        return body;
    }

    @PostMapping("/unlock")
    public ResponseEntity<Map<String, Object>> unlock(@RequestBody(required = false) UnlockRequest body) {
        String secret = body == null ? null : body.secret();
        // v0.3.0: collaborator keys have their own entry; one typed here is refused without counting as a wrong password.
        if (AccessService.looksLikeKey(secret)) return ResponseEntity.badRequest().body(Map.of("error", "collab_key"));
        var r = auth.unlock(secret);
        return switch (r) {
            case AuthService.UnlockResult.Ok ok -> ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie(ok.token(), -1).toString())
                .body(Map.of("unlocked", true, "role", "owner", "mustChangePassword", ok.recovery()));
            case AuthService.UnlockResult.Wrong w -> ResponseEntity.status(401).body(Map.of("error", "wrong", "remaining", w.remaining(), "retryAfter", w.retryAfter()));
            case AuthService.UnlockResult.Throttled t -> ResponseEntity.status(429).header(HttpHeaders.RETRY_AFTER, String.valueOf(t.retryAfter())).body(Map.of("error", "throttled", "retryAfter", t.retryAfter()));
            case AuthService.UnlockResult.NotConfigured n -> ResponseEntity.status(409).body(Map.of("error", "not_configured"));
        };
    }

    @PostMapping("/collab")
    public ResponseEntity<Map<String, Object>> collab(@RequestBody(required = false) CollabRequest body) {
        if (body == null || !Boolean.TRUE.equals(body.confirm())) return ResponseEntity.badRequest().body(Map.of("error", "confirm"));
        // v0.4.0: the name is asked only on a key's first entry; after that the key keeps its person
        boolean typed = body.name() != null && !body.name().isBlank();
        String name = typed ? AccessService.cleanName(body.name()) : null;
        if (typed && name == null) return ResponseEntity.badRequest().body(Map.of("error", "name"));
        return switch (access.enter(body.key(), name)) {
            case AccessService.EnterResult.Ok ok -> ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie(ok.token(), -1).toString())
                .body(Map.of("unlocked", true, "role", "collab", "project", ok.invite().projects().getFirst().id(), "mustChangePassword", false));
            case AccessService.EnterResult.Wrong w -> ResponseEntity.status(401).body(Map.of("error", "wrong", "remaining", w.remaining(), "retryAfter", w.retryAfter()));
            case AccessService.EnterResult.Throttled t -> ResponseEntity.status(429).header(HttpHeaders.RETRY_AFTER, String.valueOf(t.retryAfter())).body(Map.of("error", "throttled", "retryAfter", t.retryAfter()));
            case AccessService.EnterResult.NameRequired n -> ResponseEntity.badRequest().body(Map.of("error", "name_required"));
        };
    }

    /** Activity heartbeat from the workspace. AuthFilter already slid the session window. */
    @PostMapping("/ping")
    public ResponseEntity<Void> ping() {
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/lock")
    public ResponseEntity<Void> lock(HttpServletRequest req) {
        auth.lock(token(req));
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, cookie("", 0).toString()).build();
    }

    @PostMapping("/password")
    public ResponseEntity<Map<String, Object>> password(HttpServletRequest req, @RequestBody PasswordRequest body) {
        var r = auth.changePassword(token(req), body.current(), body.next());
        return switch (r) {
            case AuthService.ChangeResult.Ok ok -> ResponseEntity.ok(Map.<String, Object>of("recoveryCodes", List.copyOf(ok.recoveryCodes())));
            case AuthService.ChangeResult.Rejected x -> ResponseEntity.status("locked".equals(x.reason()) ? 401 : 400).body(Map.of("error", x.reason()));
        };
    }

    private ResponseCookie cookie(String value, long maxAge) {
        // No Max-Age on unlock: a browser-session cookie, so closing the browser locks the workspace too.
        var b = ResponseCookie.from(COOKIE, value).httpOnly(true).secure(secureCookie).sameSite("Strict").path("/api");
        if (maxAge >= 0) b.maxAge(maxAge);
        return b.build();
    }
}
