package dev.pdw.api.projects;

import java.util.LinkedHashMap;
import java.util.Map;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import dev.pdw.api.access.AccessService;
import dev.pdw.api.auth.AuthFilter;
import dev.pdw.api.auth.Sessions;

/** /api/collab (v0.3.0, replaces /api/guest): who the collaborator is, and tool-use reports. */
@RestController
@RequestMapping("/api/collab")
public class CollabController {

    public record ToolRequest(String tool, String detail) {}

    private final Actors actors;
    private final AccessService access;
    private final ProjectService projects;

    public CollabController(Actors actors, AccessService access, ProjectService projects) {
        this.actors = actors;
        this.access = access;
        this.projects = projects;
    }

    @GetMapping("/me")
    public Map<String, Object> me(HttpServletRequest req) {
        var a = actors.of(req);
        var m = new LinkedHashMap<String, Object>();
        if (a.owner()) { m.put("role", "owner"); return m; }
        var inv = access.inviteFor((Sessions.Session) req.getAttribute(AuthFilter.SESSION)).orElseThrow(Actors.Locked::new);
        m.put("role", "collab");
        m.put("actor", a.id());
        m.put("name", a.name());
        m.put("invite", inv.label());
        m.put("project", inv.projects().getFirst());
        m.put("expiresAt", inv.expiresAt());
        m.put("can", java.util.List.of("view", "comment", "take", "status-own", "upload", "download", "delete-own", "tools"));
        m.put("maxFile", projects.limits().maxFileBytes());
        return m;
    }

    @PostMapping("/tool")
    public ResponseEntity<Void> tool(HttpServletRequest req, @RequestBody ToolRequest body) {
        projects.toolUsed(actors.of(req), body.tool(), body.detail());
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler(ProjectService.Denied.class)
    ResponseEntity<Map<String, Object>> denied() { return ResponseEntity.status(403).body(Map.of("error", "forbidden")); }

    @ExceptionHandler(Actors.Locked.class)
    ResponseEntity<Map<String, Object>> locked() { return ResponseEntity.status(401).body(Map.of("error", "locked")); }
}
