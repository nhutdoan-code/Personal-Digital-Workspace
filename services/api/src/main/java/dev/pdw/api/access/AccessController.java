package dev.pdw.api.access;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Owner-only (AuthFilter keeps collaborators out): invites and the audit log, with a CSV export for review. */
@RestController
@RequestMapping("/api/access")
public class AccessController {

    public record CreateRequest(String label, String email, List<Invites.Scope> projects, Integer days) {}

    private final AccessService access;
    private final dev.pdw.api.projects.ProjectStore projects;

    public AccessController(AccessService access, dev.pdw.api.projects.ProjectStore projects) {
        this.access = access;
        this.projects = projects;
    }

    static Map<String, Object> view(Invites.Invite i, Instant now) {
        var m = new LinkedHashMap<String, Object>();
        m.put("id", i.id());
        m.put("label", i.label());
        m.put("email", i.email());
        m.put("person", i.person());
        m.put("projects", i.projects());
        m.put("createdAt", i.createdAt());
        m.put("expiresAt", i.expiresAt());
        m.put("revokedAt", i.revokedAt());
        m.put("lastUsedAt", i.lastUsedAt());
        m.put("uses", i.uses());
        m.put("state", i.revokedAt() != null ? "revoked" : now.isBefore(i.expiresAt()) ? "active" : "expired");
        return m;
    }

    @GetMapping("/invites")
    public List<Map<String, Object>> invites() {
        Instant now = Instant.now();
        return access.list().stream().map(i -> view(i, now)).toList();
    }

    @PostMapping("/invites")
    public ResponseEntity<Map<String, Object>> create(@RequestBody CreateRequest body) {
        // a collaborator works in a project that lives on the server (v0.3.0)
        if (body.projects() == null || body.projects().size() != 1 || body.projects().getFirst() == null
            || projects.doc(body.projects().getFirst().id()).isEmpty()) return ResponseEntity.badRequest().body(Map.of("error", "project"));
        try {
            var c = access.create(body.label(), body.email(), body.projects(), body.days() == null ? 7 : body.days());
            var m = view(c.invite(), Instant.now());
            m.put("key", c.key()); // shown once, never stored in plain text
            return ResponseEntity.ok(m);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/invites/{id}")
    public ResponseEntity<Void> revoke(@PathVariable long id) {
        return access.revoke(id) ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build();
    }

    @GetMapping("/audit")
    public List<Audit.Entry> audit(@RequestParam(defaultValue = "100") int limit, @RequestParam(required = false) String actor,
                                   @RequestParam(required = false) String project, @RequestParam(required = false) Boolean ok,
                                   @RequestParam(required = false) Long before) {
        return access.audit(new Audit.Query(actor, project, ok, before, Math.min(limit, 500)));
    }

    /** The whole filtered log (up to 5000 rows) as CSV, to keep or compare outside the workspace. */
    @GetMapping(value = "/audit.csv", produces = "text/csv")
    public ResponseEntity<String> auditCsv(@RequestParam(required = false) String actor, @RequestParam(required = false) String project,
                                           @RequestParam(required = false) Boolean ok) {
        var sb = new StringBuilder("\uFEFFid,at,actor,name,project,action,target,ok\n");
        for (var e : access.audit(new Audit.Query(actor, project, ok, null, 5000))) {
            sb.append(e.id()).append(',').append(e.at()).append(',').append(csv(e.actor())).append(',').append(csv(e.name())).append(',')
              .append(csv(e.project())).append(',').append(csv(e.action())).append(',').append(csv(e.target())).append(',').append(e.ok()).append('\n');
        }
        return ResponseEntity.ok()
            .header("Content-Disposition", "attachment; filename=pdw-audit-" + java.time.LocalDate.now() + ".csv")
            .contentType(org.springframework.http.MediaType.parseMediaType("text/csv; charset=utf-8"))
            .body(sb.toString());
    }

    /** Quotes a CSV cell and defuses spreadsheet formulas (=, +, -, @ at the start). */
    static String csv(String v) {
        if (v == null) return "";
        String s = v;
        if (!s.isEmpty() && "=+-@\t\r".indexOf(s.charAt(0)) >= 0) s = "'" + s;
        return "\"" + s.replace("\"", "\"\"") + "\"";
    }
}
