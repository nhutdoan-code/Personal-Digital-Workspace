package dev.pdw.api.code;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import dev.pdw.api.projects.Actors;
import dev.pdw.api.projects.ProjectService;

/** /api/projects/{id}/code (v0.4.0). Under /api/projects so AuthFilter treats it like the rest of a project. */
@RestController
@RequestMapping("/api/projects/{id}/code")
public class CodeController {

    public record ConnectRequest(String url) {}
    public record BranchRequest(String taskId) {}
    public record SaveRequest(String content) {}
    public record CommitRequest(String title, String description) {}

    private final CodeService code;
    private final Actors actors;

    public CodeController(CodeService code, Actors actors) {
        this.code = code;
        this.actors = actors;
    }

    @GetMapping
    public Map<String, Object> status(@PathVariable String id, HttpServletRequest req) {
        return code.status(actors.of(req), id);
    }

    @PostMapping("/connect")
    public Map<String, Object> connect(@PathVariable String id, @RequestBody ConnectRequest body, HttpServletRequest req) {
        return code.connect(actors.of(req), id, body == null ? null : body.url());
    }

    @DeleteMapping("/connect")
    public ResponseEntity<Void> disconnect(@PathVariable String id, HttpServletRequest req) {
        code.disconnect(actors.of(req), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/fetch")
    public Map<String, Object> fetch(@PathVariable String id, HttpServletRequest req) {
        return code.fetch(actors.of(req), id);
    }

    @PostMapping("/branches")
    public Map<String, Object> branch(@PathVariable String id, @RequestBody BranchRequest body, HttpServletRequest req) {
        return code.taskBranch(actors.of(req), id, body == null ? null : body.taskId());
    }

    @GetMapping("/tree")
    public List<Map<String, Object>> tree(@PathVariable String id, @RequestParam String branch, HttpServletRequest req) {
        return code.tree(actors.of(req), id, branch);
    }

    @GetMapping("/file")
    public Map<String, Object> read(@PathVariable String id, @RequestParam String branch, @RequestParam String path, HttpServletRequest req) {
        return code.read(actors.of(req), id, branch, path);
    }

    @PutMapping("/file")
    public Map<String, Object> save(@PathVariable String id, @RequestParam String branch, @RequestParam String path, @RequestBody SaveRequest body, HttpServletRequest req) {
        return code.save(actors.of(req), id, branch, path, body == null ? null : body.content());
    }

    @DeleteMapping("/file")
    public ResponseEntity<Void> delete(@PathVariable String id, @RequestParam String branch, @RequestParam String path, HttpServletRequest req) {
        code.delete(actors.of(req), id, branch, path);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/discard")
    public ResponseEntity<Void> discard(@PathVariable String id, @RequestParam String branch, @RequestParam String path, HttpServletRequest req) {
        code.discard(actors.of(req), id, branch, path);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/upload")
    public Map<String, Object> upload(@PathVariable String id, @RequestParam String branch, @RequestParam("files") List<MultipartFile> files,
                                      @RequestParam("paths") List<String> paths, HttpServletRequest req) throws IOException {
        if (files.size() != paths.size()) throw new ProjectService.Invalid("paths");
        var list = new ArrayList<Map.Entry<String, byte[]>>();
        for (int i = 0; i < files.size(); i++) list.add(Map.entry(paths.get(i), files.get(i).getBytes()));
        return code.upload(actors.of(req), id, branch, list);
    }

    @GetMapping("/changes")
    public Map<String, Object> changes(@PathVariable String id, @RequestParam String branch, HttpServletRequest req) {
        return code.changes(actors.of(req), id, branch);
    }

    @PostMapping("/commit")
    public Map<String, Object> commit(@PathVariable String id, @RequestParam String branch, @RequestBody CommitRequest body, HttpServletRequest req) {
        return code.commit(actors.of(req), id, branch, body == null ? null : body.title(), body == null ? null : body.description());
    }

    @PostMapping("/push")
    public Map<String, Object> push(@PathVariable String id, @RequestParam String branch, HttpServletRequest req) {
        return code.push(actors.of(req), id, branch);
    }

    @PostMapping("/merge")
    public Map<String, Object> merge(@PathVariable String id, @RequestParam String branch, HttpServletRequest req) {
        return code.merge(actors.of(req), id, branch);
    }

    @GetMapping("/log")
    public List<Map<String, Object>> log(@PathVariable String id, @RequestParam String branch, HttpServletRequest req) {
        return code.log(actors.of(req), id, branch);
    }

    @GetMapping("/activity")
    public List<Map<String, Object>> activity(@PathVariable String id, HttpServletRequest req) {
        return code.activity(actors.of(req), id);
    }

    @GetMapping("/zip")
    public void zip(@PathVariable String id, @RequestParam String branch, HttpServletRequest req, HttpServletResponse res) throws IOException {
        var a = actors.of(req);
        res.setContentType("application/zip");
        res.setHeader("X-Content-Type-Options", "nosniff");
        String name = (id + "-" + branch).replaceAll("[^A-Za-z0-9._-]", "-");
        res.setHeader("Content-Disposition", "attachment; filename=\"" + name + ".zip\"");
        code.zip(a, id, branch, res.getOutputStream());
    }

    @ExceptionHandler(ProjectService.Denied.class)
    ResponseEntity<Map<String, Object>> denied() { return ResponseEntity.status(403).body(Map.of("error", "forbidden")); }

    @ExceptionHandler(ProjectService.NotFound.class)
    ResponseEntity<Map<String, Object>> notFound(ProjectService.NotFound e) { return ResponseEntity.status(404).body(Map.of("error", "not_found", "what", e.getMessage())); }

    @ExceptionHandler(ProjectService.Invalid.class)
    ResponseEntity<Map<String, Object>> invalid(ProjectService.Invalid e) { return ResponseEntity.badRequest().body(Map.of("error", e.getMessage())); }

    @ExceptionHandler(ProjectService.Conflict.class)
    ResponseEntity<Map<String, Object>> conflict(ProjectService.Conflict e) { return ResponseEntity.status(409).body(Map.of("error", e.getMessage())); }

    @ExceptionHandler(GitRepos.GitFailure.class)
    ResponseEntity<Map<String, Object>> git(GitRepos.GitFailure e) { return ResponseEntity.status(409).body(Map.of("error", e.getMessage())); }

    @ExceptionHandler(Actors.Locked.class)
    ResponseEntity<Map<String, Object>> locked() { return ResponseEntity.status(401).body(Map.of("error", "locked")); }
}
