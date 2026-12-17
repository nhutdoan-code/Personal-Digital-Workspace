package dev.pdw.api.projects;

import java.sql.Date;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
class JdbcProjectStore implements ProjectStore {

    private static final String DOC = "SELECT id, data::text, visibility, position, updated_at FROM project";
    private static final String TASK = "SELECT id, project_id, title, status, assignee, assignee_name, created, created_by, position FROM project_task";
    private static final String COMMENT = "SELECT id, project_id, task_id, author, author_name, body, created_at FROM project_comment";
    private static final String FILE = "SELECT id, project_id, name, mime, size, sha256, author, author_name, created_at FROM project_file";
    private final JdbcTemplate jdbc;

    JdbcProjectStore(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private static Doc doc(ResultSet rs, int i) throws SQLException {
        return new Doc(rs.getString(1), rs.getString(2), rs.getString(3), rs.getInt(4), rs.getTimestamp(5).toInstant());
    }

    private static Task task(ResultSet rs, int i) throws SQLException {
        return new Task(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getString(5), rs.getString(6), rs.getDate(7).toLocalDate(), rs.getString(8), rs.getInt(9));
    }

    private static Comment comment(ResultSet rs, int i) throws SQLException {
        return new Comment(rs.getLong(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getString(5), rs.getString(6), rs.getTimestamp(7).toInstant());
    }

    private static FileMeta file(ResultSet rs, int i) throws SQLException {
        return new FileMeta(rs.getLong(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getLong(5), rs.getString(6), rs.getString(7), rs.getString(8), rs.getTimestamp(9).toInstant());
    }

    @Override
    public int count() {
        Integer n = jdbc.queryForObject("SELECT count(*) FROM project", Integer.class);
        return n == null ? 0 : n;
    }

    @Override
    public List<Doc> all() {
        return jdbc.query(DOC + " ORDER BY position, id", JdbcProjectStore::doc);
    }

    @Override
    public List<Doc> byVisibility(String visibility) {
        return jdbc.query(DOC + " WHERE visibility = ? ORDER BY position, id", JdbcProjectStore::doc, visibility);
    }

    @Override
    public Optional<Doc> doc(String id) {
        return jdbc.query(DOC + " WHERE id = ?", JdbcProjectStore::doc, id).stream().findFirst();
    }

    @Override
    public void upsert(String id, String json, String visibility, Integer position) {
        jdbc.update("""
            INSERT INTO project (id, data, visibility, position) VALUES (?, ?::jsonb, ?, coalesce(?, (SELECT coalesce(min(position), 0) - 1 FROM project)))
            ON CONFLICT (id) DO UPDATE SET data = excluded.data, visibility = excluded.visibility, updated_at = now()
            """, id, json, visibility, position);
    }

    @Override
    public boolean delete(String id) {
        return jdbc.update("DELETE FROM project WHERE id = ?", id) == 1;
    }

    @Override
    @Transactional
    public void importAll(List<Doc> docs, List<Task> tasks) {
        for (Doc d : docs) jdbc.update("INSERT INTO project (id, data, visibility, position) VALUES (?, ?::jsonb, ?, ?)", d.id(), d.json(), d.visibility(), d.position());
        for (Task t : tasks) insertTask(t);
    }

    @Override
    public List<Task> tasks(String projectId) {
        return jdbc.query(TASK + " WHERE project_id = ? ORDER BY position, created, id", JdbcProjectStore::task, projectId);
    }

    @Override
    public Optional<Task> task(String projectId, String taskId) {
        return jdbc.query(TASK + " WHERE project_id = ? AND id = ?", JdbcProjectStore::task, projectId, taskId).stream().findFirst();
    }

    @Override
    public void insertTask(Task t) {
        jdbc.update("INSERT INTO project_task (id, project_id, title, status, assignee, assignee_name, created, created_by, position) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            t.id(), t.projectId(), t.title(), t.status(), t.assignee(), t.assigneeName(), Date.valueOf(t.created()), t.createdBy(), t.position());
    }

    @Override
    public void updateTask(Task t) {
        jdbc.update("UPDATE project_task SET title = ?, status = ?, assignee = ?, assignee_name = ?, updated_at = now() WHERE project_id = ? AND id = ?",
            t.title(), t.status(), t.assignee(), t.assigneeName(), t.projectId(), t.id());
    }

    @Override
    public boolean deleteTask(String projectId, String taskId) {
        return jdbc.update("DELETE FROM project_task WHERE project_id = ? AND id = ?", projectId, taskId) == 1;
    }

    @Override
    public List<Comment> comments(String projectId, int limit) {
        return jdbc.query(COMMENT + " WHERE project_id = ? AND deleted_at IS NULL ORDER BY id DESC LIMIT ?", JdbcProjectStore::comment, projectId, limit);
    }

    @Override
    public Optional<Comment> comment(String projectId, long id) {
        return jdbc.query(COMMENT + " WHERE project_id = ? AND id = ? AND deleted_at IS NULL", JdbcProjectStore::comment, projectId, id).stream().findFirst();
    }

    @Override
    public long addComment(String projectId, String taskId, String author, String authorName, String body) {
        return jdbc.queryForObject("INSERT INTO project_comment (project_id, task_id, author, author_name, body) VALUES (?, ?, ?, ?, ?) RETURNING id",
            Long.class, projectId, taskId, author, authorName, body);
    }

    @Override
    public boolean deleteComment(String projectId, long id) {
        return jdbc.update("UPDATE project_comment SET deleted_at = now() WHERE project_id = ? AND id = ? AND deleted_at IS NULL", projectId, id) == 1;
    }

    @Override
    public List<FileMeta> files(String projectId) {
        return jdbc.query(FILE + " WHERE project_id = ? AND deleted_at IS NULL ORDER BY id DESC", JdbcProjectStore::file, projectId);
    }

    @Override
    public Optional<FileMeta> file(String projectId, long id) {
        return jdbc.query(FILE + " WHERE project_id = ? AND id = ? AND deleted_at IS NULL", JdbcProjectStore::file, projectId, id).stream().findFirst();
    }

    @Override
    public long addFile(String projectId, String name, String mime, long size, String sha256, String author, String authorName) {
        return jdbc.queryForObject("INSERT INTO project_file (project_id, name, mime, size, sha256, author, author_name) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id",
            Long.class, projectId, name, mime, size, sha256, author, authorName);
    }

    @Override
    public boolean deleteFile(String projectId, long id) {
        return jdbc.update("UPDATE project_file SET deleted_at = now() WHERE project_id = ? AND id = ? AND deleted_at IS NULL", projectId, id) == 1;
    }

    @Override
    public long usedBytes(String projectId) {
        Long n = jdbc.queryForObject("SELECT coalesce(sum(size), 0) FROM project_file WHERE project_id = ? AND deleted_at IS NULL", Long.class, projectId);
        return n == null ? 0 : n;
    }

}
