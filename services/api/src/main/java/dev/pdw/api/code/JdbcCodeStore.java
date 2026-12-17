package dev.pdw.api.code;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
class JdbcCodeStore implements CodeStore {

    private static final String DRAFT = "SELECT project_id, branch, path, content, base_blob, updated_at, updated_by, updated_by_name FROM code_draft";
    private final JdbcTemplate jdbc;

    JdbcCodeStore(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private static java.time.Instant ts(ResultSet rs, int i) throws SQLException {
        Timestamp t = rs.getTimestamp(i);
        return t == null ? null : t.toInstant();
    }

    private static Draft draft(ResultSet rs, int i) throws SQLException {
        return new Draft(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getString(5), ts(rs, 6), rs.getString(7), rs.getString(8));
    }

    @Override
    public Optional<Repo> repo(String projectId) {
        return jdbc.query("SELECT project_id, url, default_branch, connected_at, fetched_at, last_error FROM code_repo WHERE project_id = ?",
            (rs, i) -> new Repo(rs.getString(1), rs.getString(2), rs.getString(3), ts(rs, 4), ts(rs, 5), rs.getString(6)), projectId).stream().findFirst();
    }

    @Override
    public void saveRepo(String projectId, String url, String defaultBranch) {
        jdbc.update("""
            INSERT INTO code_repo (project_id, url, default_branch, fetched_at) VALUES (?, ?, ?, now())
            ON CONFLICT (project_id) DO UPDATE SET url = EXCLUDED.url, default_branch = EXCLUDED.default_branch, connected_at = now(), fetched_at = now(), last_error = NULL""",
            projectId, url, defaultBranch);
    }

    @Override
    public void fetched(String projectId, String error) {
        if (error == null) jdbc.update("UPDATE code_repo SET fetched_at = now(), last_error = NULL WHERE project_id = ?", projectId);
        else jdbc.update("UPDATE code_repo SET last_error = ? WHERE project_id = ?", error, projectId);
    }

    @Override
    public void removeRepo(String projectId) {
        jdbc.update("DELETE FROM code_draft WHERE project_id = ?", projectId);
        jdbc.update("DELETE FROM code_contrib WHERE project_id = ?", projectId);
        jdbc.update("DELETE FROM code_branch WHERE project_id = ?", projectId);
        jdbc.update("DELETE FROM code_repo WHERE project_id = ?", projectId);
    }

    @Override
    public List<Branch> branches(String projectId) {
        return jdbc.query("SELECT project_id, branch, task_id, created_by, created_at FROM code_branch WHERE project_id = ?",
            (rs, i) -> new Branch(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), ts(rs, 5)), projectId);
    }

    @Override
    public void addBranch(String projectId, String branch, String taskId, String createdBy) {
        jdbc.update("INSERT INTO code_branch (project_id, branch, task_id, created_by) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING", projectId, branch, taskId, createdBy);
    }

    @Override
    public List<Draft> drafts(String projectId, String branch) {
        return jdbc.query(DRAFT + " WHERE project_id = ? AND branch = ? ORDER BY path", JdbcCodeStore::draft, projectId, branch);
    }

    @Override
    public Optional<Draft> draft(String projectId, String branch, String path) {
        return jdbc.query(DRAFT + " WHERE project_id = ? AND branch = ? AND path = ?", JdbcCodeStore::draft, projectId, branch, path).stream().findFirst();
    }

    @Override
    public void putDraft(Draft d) {
        jdbc.update("""
            INSERT INTO code_draft (project_id, branch, path, content, base_blob, updated_at, updated_by, updated_by_name) VALUES (?, ?, ?, ?, ?, now(), ?, ?)
            ON CONFLICT (project_id, branch, path) DO UPDATE SET content = EXCLUDED.content, updated_at = now(),
              updated_by = EXCLUDED.updated_by, updated_by_name = EXCLUDED.updated_by_name""",
            d.projectId(), d.branch(), d.path(), d.content(), d.baseBlob(), d.updatedBy(), d.updatedByName());
    }

    @Override
    public boolean dropDraft(String projectId, String branch, String path) {
        return jdbc.update("DELETE FROM code_draft WHERE project_id = ? AND branch = ? AND path = ?", projectId, branch, path) > 0;
    }

    @Override
    public void clearDrafts(String projectId, String branch) {
        jdbc.update("DELETE FROM code_draft WHERE project_id = ? AND branch = ?", projectId, branch);
    }

    @Override
    public void contributed(String projectId, String branch, Contrib c) {
        jdbc.update("""
            INSERT INTO code_contrib (project_id, branch, actor, name, email) VALUES (?, ?, ?, ?, ?)
            ON CONFLICT (project_id, branch, actor) DO UPDATE SET name = EXCLUDED.name, email = EXCLUDED.email""",
            projectId, branch, c.actor(), c.name(), c.email());
    }

    @Override
    public List<Contrib> contributors(String projectId, String branch) {
        return jdbc.query("SELECT actor, name, email FROM code_contrib WHERE project_id = ? AND branch = ? ORDER BY name",
            (rs, i) -> new Contrib(rs.getString(1), rs.getString(2), rs.getString(3)), projectId, branch);
    }

    @Override
    public void clearContributors(String projectId, String branch) {
        jdbc.update("DELETE FROM code_contrib WHERE project_id = ? AND branch = ?", projectId, branch);
    }
}
