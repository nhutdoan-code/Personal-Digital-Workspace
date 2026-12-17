package dev.pdw.api.access;

import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
class JdbcAudit implements Audit {

    private static final Logger log = LoggerFactory.getLogger(JdbcAudit.class);
    /** v0.3.0: collaborator activity must stay reviewable, so far more rows are kept than in v0.2.0. */
    private static final int KEEP = 200_000;
    private final JdbcTemplate jdbc;
    private final AtomicInteger writes = new AtomicInteger();

    JdbcAudit(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private static String cut(String s, int n) {
        return s == null ? null : s.length() > n ? s.substring(0, n) : s;
    }

    @Override
    public void log(String actor, String name, String project, String action, String target, boolean ok) {
        try {
            jdbc.update("INSERT INTO audit_log (actor, actor_name, project_id, action, target, ok) VALUES (?, ?, ?, ?, ?, ?)",
                actor, cut(name, 60), cut(project, 80), action, cut(target, 300), ok);
            if (writes.incrementAndGet() % 500 == 0) jdbc.update("DELETE FROM audit_log WHERE id <= (SELECT max(id) FROM audit_log) - ?", KEEP);
        } catch (RuntimeException e) {
            // auditing must never break the request it describes
            log.warn("audit write failed: {}", e.getMessage());
        }
    }

    @Override
    public List<Entry> find(Query q) {
        var where = new ArrayList<String>();
        var args = new ArrayList<Object>();
        if (q.actor() != null && !q.actor().isBlank()) {
            if (q.actor().equals("collab")) where.add("actor LIKE 'collab:%'");
            else { where.add("actor = ?"); args.add(q.actor()); }
        }
        if (q.project() != null && !q.project().isBlank()) { where.add("project_id = ?"); args.add(q.project()); }
        if (q.ok() != null) { where.add("ok = ?"); args.add(q.ok()); }
        if (q.before() != null) { where.add("id < ?"); args.add(q.before()); }
        args.add(Math.max(1, Math.min(5000, q.limit())));
        String sql = "SELECT id, at, actor, actor_name, project_id, action, target, ok FROM audit_log"
            + (where.isEmpty() ? "" : " WHERE " + String.join(" AND ", where)) + " ORDER BY id DESC LIMIT ?";
        return jdbc.query(sql, (rs, i) -> {
            Timestamp at = rs.getTimestamp(2);
            return new Entry(rs.getLong(1), at.toInstant(), rs.getString(3), rs.getString(4), rs.getString(5), rs.getString(6), rs.getString(7), rs.getBoolean(8));
        }, args.toArray());
    }
}
