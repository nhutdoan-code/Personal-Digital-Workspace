package dev.pdw.api.projects;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.List;
import java.util.Map;
import java.util.Set;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * /api/projects (v0.3.0). The owner reaches every route; a collaborator reaches the routes of the one
 * project in their invite, and ProjectService decides action by action. AuthFilter lets collaborator
 * sessions through to /api/projects/** only; this class turns the session into an Actor.
 */
@RestController
@RequestMapping("/api/projects")
public class ProjectController {

    public record ImportRequest(List<Map<String, Object>> projects) {}
    public record TaskRequest(String title) {}
    public record CommentRequest(String body, String taskId) {}

    /** Served inline only when the browser cannot run them as a page; everything else downloads. */
    private static final Set<String> INLINE = Set.of("image/png", "image/jpeg", "image/webp", "image/gif", "application/pdf", "text/plain");

    private final ProjectService projects;
    private final Actors actors;

    public ProjectController(ProjectService projects, Actors actors) {
        this.projects = projects;
        this.actors = actors;
    }

    @GetMapping
    public List<Map<String, Object>> list(HttpServletRequest req) {
        return projects.list(actors.of(req));
    }

    @PostMapping("/import")
    public Map<String, Object> importAll(HttpServletRequest req, @RequestBody ImportRequest body) {
        return Map.of("imported", projects.importAll(actors.of(req), body.projects()));
    }

    @GetMapping("/{id}")
    public Map<String, Object> view(HttpServletRequest req, @PathVariable String id) {
        return projects.view(actors.of(req), id);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Void> save(HttpServletRequest req, @PathVariable String id, @RequestBody Map<String, Object> data) {
        projects.save(actors.of(req), id, data);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(HttpServletRequest req, @PathVariable String id) {
        projects.delete(actors.of(req), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/tasks")
    public Map<String, Object> addTask(HttpServletRequest req, @PathVariable String id, @RequestBody TaskRequest body) {
        return projects.addTask(actors.of(req), id, body.title());
    }

    @PatchMapping("/{id}/tasks/{tid}")
    public Map<String, Object> updateTask(HttpServletRequest req, @PathVariable String id, @PathVariable String tid, @RequestBody Map<String, Object> patch) {
        return projects.updateTask(actors.of(req), id, tid, patch);
    }

    @DeleteMapping("/{id}/tasks/{tid}")
    public ResponseEntity<Void> deleteTask(HttpServletRequest req, @PathVariable String id, @PathVariable String tid) {
        projects.deleteTask(actors.of(req), id, tid);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/comments")
    public List<Map<String, Object>> comments(HttpServletRequest req, @PathVariable String id) {
        return projects.comments(actors.of(req), id);
    }

    @PostMapping("/{id}/comments")
    public Map<String, Object> comment(HttpServletRequest req, @PathVariable String id, @RequestBody CommentRequest body) {
        return projects.comment(actors.of(req), id, body.taskId(), body.body());
    }

    @DeleteMapping("/{id}/comments/{cid}")
    public ResponseEntity<Void> deleteComment(HttpServletRequest req, @PathVariable String id, @PathVariable long cid) {
        projects.deleteComment(actors.of(req), id, cid);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/files")
    public Map<String, Object> files(HttpServletRequest req, @PathVariable String id) {
        return projects.files(actors.of(req), id);
    }

    @PostMapping(path = "/{id}/files", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, Object> upload(HttpServletRequest req, @PathVariable String id, @RequestParam("file") MultipartFile file) throws IOException {
        try (var in = file.getInputStream()) {
            return projects.upload(actors.of(req), id, file.getOriginalFilename(), file.getContentType(), in);
        }
    }

    @GetMapping("/{id}/files/{fid}")
    public ResponseEntity<Resource> download(HttpServletRequest req, @PathVariable String id, @PathVariable long fid) {
        var d = projects.download(actors.of(req), id, fid);
        if (!Files.isRegularFile(d.path())) throw new ProjectService.NotFound("file");
        String mime = d.meta().mime();
        boolean inline = INLINE.contains(mime);
        String enc = URLEncoder.encode(d.meta().name(), StandardCharsets.UTF_8).replace("+", "%20");
        return ResponseEntity.ok()
            .contentType(inline ? MediaType.parseMediaType(mime) : MediaType.APPLICATION_OCTET_STREAM)
            .contentLength(d.meta().size())
            .header(HttpHeaders.CONTENT_DISPOSITION, (inline ? "inline" : "attachment") + "; filename*=UTF-8''" + enc)
            .header("X-Content-Type-Options", "nosniff")
            .header("Content-Security-Policy", "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox")
            .header(HttpHeaders.CACHE_CONTROL, "private, no-store")
            .body(new FileSystemResource(d.path()));
    }

    @DeleteMapping("/{id}/files/{fid}")
    public ResponseEntity<Void> deleteFile(HttpServletRequest req, @PathVariable String id, @PathVariable long fid) {
        projects.deleteFile(actors.of(req), id, fid);
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler(ProjectService.Denied.class)
    ResponseEntity<Map<String, Object>> denied() { return ResponseEntity.status(403).body(Map.of("error", "forbidden")); }

    @ExceptionHandler(ProjectService.NotFound.class)
    ResponseEntity<Map<String, Object>> notFound(ProjectService.NotFound e) { return ResponseEntity.status(404).body(Map.of("error", "not_found", "what", e.getMessage())); }

    @ExceptionHandler(ProjectService.Invalid.class)
    ResponseEntity<Map<String, Object>> invalid(ProjectService.Invalid e) { return ResponseEntity.badRequest().body(Map.of("error", e.getMessage())); }

    @ExceptionHandler(ProjectService.Conflict.class)
    ResponseEntity<Map<String, Object>> conflict(ProjectService.Conflict e) { return ResponseEntity.status(409).body(Map.of("error", e.getMessage())); }

    @ExceptionHandler(Actors.Locked.class)
    ResponseEntity<Map<String, Object>> locked() { return ResponseEntity.status(401).body(Map.of("error", "locked")); }
}
