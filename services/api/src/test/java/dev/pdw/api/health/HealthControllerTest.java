package dev.pdw.api.health;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

class HealthControllerTest {

    @Test
    void allProbesUpGives200() {
        var c = new HealthController(List.of(() -> ServiceHealth.up("database", "ok"), () -> ServiceHealth.up("redis", "PONG")), "0.1.0");
        var r = c.health();
        assertThat(r.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(r.getBody().status()).isEqualTo(ServiceHealth.Status.UP);
        assertThat(r.getBody().services()).extracting(ServiceHealth::name).containsExactly("api", "database", "redis");
    }

    @Test
    void oneProbeDownGives503() {
        var c = new HealthController(List.of(() -> ServiceHealth.up("database", "ok"), () -> ServiceHealth.down("intel", "ConnectException")), "0.1.0");
        var r = c.health();
        assertThat(r.getStatusCode()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE);
        assertThat(r.getBody().status()).isEqualTo(ServiceHealth.Status.DOWN);
    }
}
