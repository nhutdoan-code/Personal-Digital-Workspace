package dev.pdw.api.auth;

import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
class JdbcOwnerSecrets implements OwnerSecrets {

    private final JdbcTemplate jdbc;

    JdbcOwnerSecrets(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Optional<String> passwordHash() {
        return jdbc.query("SELECT password_hash FROM owner_auth WHERE id = 1", (rs, i) -> rs.getString(1)).stream().findFirst();
    }

    @Override
    @Transactional
    public void replace(String passwordHash, List<String> codeHashes) {
        jdbc.update("""
            INSERT INTO owner_auth (id, password_hash, updated_at) VALUES (1, ?, now())
            ON CONFLICT (id) DO UPDATE SET password_hash = EXCLUDED.password_hash, updated_at = now()""", passwordHash);
        jdbc.update("DELETE FROM recovery_code");
        for (String h : codeHashes) jdbc.update("INSERT INTO recovery_code (code_hash) VALUES (?)", h);
    }

    @Override
    public List<StoredCode> unusedCodes() {
        return jdbc.query("SELECT id, code_hash FROM recovery_code WHERE used_at IS NULL", (rs, i) -> new StoredCode(rs.getLong(1), rs.getString(2).trim()));
    }

    @Override
    public boolean markUsed(long id) {
        return jdbc.update("UPDATE recovery_code SET used_at = now() WHERE id = ? AND used_at IS NULL", id) == 1;
    }
}
