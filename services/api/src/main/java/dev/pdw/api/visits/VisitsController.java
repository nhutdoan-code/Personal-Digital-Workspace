package dev.pdw.api.visits;

import java.time.Clock;
import java.time.Duration;
import java.util.Map;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * v0.1.13 public footer counter. Open without a session (see AuthFilter.OPEN). The body carries only a
 * random per-tab id made by the browser; nothing about the visitor is stored.
 */
@RestController
@RequestMapping("/api/public")
public class VisitsController {

    static final Pattern SID = Pattern.compile("[A-Za-z0-9-]{8,64}");

    public record Beat(String sid, boolean first) {}
    public record Leave(String sid) {}
    public record Stats(long total, int online) {}

    private final VisitStore store;
    private final Presence presence;

    @Autowired
    public VisitsController(VisitStore store) {
        this(store, new Presence(Clock.systemUTC(), Duration.ofSeconds(45)));
    }

    VisitsController(VisitStore store, Presence presence) {
        this.store = store;
        this.presence = presence;
    }

    @PostMapping("/visit")
    public ResponseEntity<?> visit(@RequestBody Beat b, jakarta.servlet.http.HttpServletRequest req) {
        if (b == null || b.sid() == null || !SID.matcher(b.sid()).matches()) return ResponseEntity.badRequest().body(Map.of("error", "bad sid"));
        long total = presence.beat(b.sid(), b.first(), client(req)) ? store.increment() : store.total();
        return ResponseEntity.ok(new Stats(total, presence.online()));
    }

    /** Client address for the per-hour limit: the first X-Forwarded-For hop set by nginx, else the socket address. Not stored. */
    static String client(jakarta.servlet.http.HttpServletRequest req) {
        if (req == null) return "";
        String f = req.getHeader("X-Forwarded-For");
        if (f != null && !f.isBlank()) return f.split(",")[0].trim();
        return req.getRemoteAddr() == null ? "" : req.getRemoteAddr();
    }

    @PostMapping("/leave")
    public ResponseEntity<Void> leave(@RequestBody(required = false) Leave l) {
        if (l != null && l.sid() != null && SID.matcher(l.sid()).matches()) presence.leave(l.sid());
        return ResponseEntity.noContent().build();
    }
}
