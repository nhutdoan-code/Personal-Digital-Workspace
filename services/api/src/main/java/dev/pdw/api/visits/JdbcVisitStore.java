package dev.pdw.api.visits;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
class JdbcVisitStore implements VisitStore {

    private final JdbcTemplate jdbc;

    JdbcVisitStore(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public long increment() {
        Long v = jdbc.queryForObject("""
            INSERT INTO site_stats (id, total_visits, updated_at) VALUES (1, 1, now())
            ON CONFLICT (id) DO UPDATE SET total_visits = site_stats.total_visits + 1, updated_at = now()
            RETURNING total_visits""", Long.class);
        return v == null ? 0 : v;
    }

    @Override
    public long total() {
        return jdbc.query("SELECT total_visits FROM site_stats WHERE id = 1", (rs, i) -> rs.getLong(1)).stream().findFirst().orElse(0L);
    }
}
