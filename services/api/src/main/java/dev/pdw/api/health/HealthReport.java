package dev.pdw.api.health;

import java.time.Instant;
import java.util.List;

public record HealthReport(ServiceHealth.Status status, String version, Instant time, List<ServiceHealth> services) {
    /** Overall status is UP only when every service is UP. */
    public static HealthReport of(String version, List<ServiceHealth> services) {
        var all = services.stream().allMatch(s -> s.status() == ServiceHealth.Status.UP);
        return new HealthReport(all ? ServiceHealth.Status.UP : ServiceHealth.Status.DOWN, version, Instant.now(), services);
    }
}
