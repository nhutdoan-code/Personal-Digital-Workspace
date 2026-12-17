package dev.pdw.api.projects;

import java.util.List;
import java.util.Map;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Open to everyone (v0.3.0): the projects the owner marked public, for the public site. Tasks are never included. */
@RestController
public class PublicProjectsController {

    private final ProjectService projects;

    public PublicProjectsController(ProjectService projects) {
        this.projects = projects;
    }

    @GetMapping("/api/public/projects")
    public ResponseEntity<List<Map<String, Object>>> list() {
        return ResponseEntity.ok().cacheControl(CacheControl.noCache()).body(projects.publicList());
    }
}
