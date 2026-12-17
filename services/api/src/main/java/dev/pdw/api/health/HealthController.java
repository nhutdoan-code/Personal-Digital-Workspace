package dev.pdw.api.health;

import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Public liveness + dependency check. Returns 503 when any dependency is down. */
@RestController
@RequestMapping("/api")
public class HealthController {

    private final List<HealthProbe> probes;
    private final String version;

    public HealthController(List<HealthProbe> probes, @Value("${pdw.version}") String version) {
        this.probes = probes;
        this.version = version;
    }

    @GetMapping("/health")
    public ResponseEntity<HealthReport> health() {
        var services = new ArrayList<ServiceHealth>();
        services.add(ServiceHealth.up("api", "Spring Boot · Java " + Runtime.version().feature()));
        probes.forEach(p -> services.add(p.check()));
        var report = HealthReport.of(version, services);
        var code = report.status() == ServiceHealth.Status.UP ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE;
        return ResponseEntity.status(code).body(report);
    }
}
