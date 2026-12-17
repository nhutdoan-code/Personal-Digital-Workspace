package dev.pdw.api.health;

import java.time.Duration;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.client.RestClient;

/**
 * Probes for the services the API depends on. Errors are reduced to a short class name so
 * connection strings or credentials never reach the response.
 */
@Configuration
public class Probes {

    @Bean @Order(1)
    HealthProbe database(JdbcTemplate jdbc) {
        return () -> {
            try {
                var pg = jdbc.queryForObject("select current_setting('server_version')", String.class);
                var vector = jdbc.queryForObject("select extversion from pg_extension where extname = 'vector'", String.class);
                return ServiceHealth.up("database", "PostgreSQL " + pg + " · pgvector " + vector);
            } catch (Exception e) {
                return ServiceHealth.down("database", e.getClass().getSimpleName());
            }
        };
    }

    @Bean @Order(2)
    HealthProbe redis(RedisConnectionFactory factory) {
        return () -> {
            try (var c = factory.getConnection()) {
                return "PONG".equals(c.ping()) ? ServiceHealth.up("redis", "PONG") : ServiceHealth.down("redis", "no PONG");
            } catch (Exception e) {
                return ServiceHealth.down("redis", e.getClass().getSimpleName());
            }
        };
    }

    @Bean @Order(3)
    HealthProbe intel(@Value("${pdw.intel.url}") String intelUrl) {
        var rf = new SimpleClientHttpRequestFactory();
        rf.setConnectTimeout(Duration.ofSeconds(2));
        rf.setReadTimeout(Duration.ofSeconds(3));
        var client = RestClient.builder().baseUrl(intelUrl).requestFactory(rf).build();
        return () -> {
            try {
                @SuppressWarnings("unchecked")
                Map<String, Object> body = client.get().uri("/health").retrieve().body(Map.class);
                return body != null && "UP".equals(body.get("status"))
                        ? ServiceHealth.up("intel", "v" + body.get("version"))
                        : ServiceHealth.down("intel", "unexpected response");
            } catch (Exception e) {
                return ServiceHealth.down("intel", e.getClass().getSimpleName());
            }
        };
    }
}
