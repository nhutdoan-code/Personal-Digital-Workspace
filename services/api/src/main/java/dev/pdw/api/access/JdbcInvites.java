package dev.pdw.api.access;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

@Repository
class JdbcInvites implements Invites {

    private static final String COLS = "id, label, projects::text, created_at, expires_at, revoked_at, last_used_at, uses, email, person";
    private final JdbcTemplate jdbc;
    private final ObjectMapper json;

    JdbcInvites(JdbcTemplate jdbc, ObjectMapper json) {
        this.jdbc = jdbc;
        this.json = json;
    }

    private Invite row(ResultSet rs, int i) throws SQLException {
        List<Scope> projects = json.readValue(rs.getString(3), new TypeReference<List<Scope>>() {});
        return new Invite(rs.getLong(1), rs.getString(2), projects, ts(rs, 4), ts(rs, 5), ts(rs, 6), ts(rs, 7), rs.getInt(8), rs.getString(9), rs.getString(10));
    }

    private static Instant ts(ResultSet rs, int i) throws SQLException {
        Timestamp t = rs.getTimestamp(i);
        return t == null ? null : t.toInstant();
    }

    @Override
    public long create(String label, String email, String keyHash, List<Scope> projects, Instant expiresAt) {
        return jdbc.queryForObject("INSERT INTO guest_invite (label, email, key_hash, projects, expires_at) VALUES (?, ?, ?, ?::jsonb, ?) RETURNING id",
            Long.class, label, email, keyHash, json.writeValueAsString(projects), Timestamp.from(expiresAt));
    }

    @Override
    public Optional<Invite> byKeyHash(String keyHash) {
        return jdbc.query("SELECT " + COLS + " FROM guest_invite WHERE key_hash = ?", this::row, keyHash).stream().findFirst();
    }

    @Override
    public Optional<Invite> byId(long id) {
        return jdbc.query("SELECT " + COLS + " FROM guest_invite WHERE id = ?", this::row, id).stream().findFirst();
    }

    @Override
    public List<Invite> all() {
        return jdbc.query("SELECT " + COLS + " FROM guest_invite ORDER BY id DESC LIMIT 200", this::row);
    }

    @Override
    public boolean revoke(long id) {
        return jdbc.update("UPDATE guest_invite SET revoked_at = now() WHERE id = ? AND revoked_at IS NULL", id) == 1;
    }

    @Override
    public void setPerson(long id, String person) {
        jdbc.update("UPDATE guest_invite SET person = ? WHERE id = ? AND person IS NULL", person, id);
    }

    @Override
    public void used(long id) {
        jdbc.update("UPDATE guest_invite SET last_used_at = now(), uses = uses + 1 WHERE id = ?", id);
    }
}
