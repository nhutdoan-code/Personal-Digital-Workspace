package dev.pdw.api.projects;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

/** Projects, tasks, comments and file metadata (v0.3.0): Postgres in production, maps in tests. */
public interface ProjectStore {

    /** json is the project document without tasks. */
    record Doc(String id, String json, String visibility, int position, Instant updatedAt) {}

    record Task(String id, String projectId, String title, String status, String assignee, String assigneeName, LocalDate created, String createdBy, int position) {
        Task with(String title, String status, String assignee, String assigneeName) {
            return new Task(id, projectId, title, status, assignee, assigneeName, created, createdBy, position);
        }
    }

    record Comment(long id, String projectId, String taskId, String author, String authorName, String body, Instant createdAt) {}

    record FileMeta(long id, String projectId, String name, String mime, long size, String sha256, String author, String authorName, Instant createdAt) {}

    int count();

    List<Doc> all();

    List<Doc> byVisibility(String visibility);

    Optional<Doc> doc(String id);

    void upsert(String id, String json, String visibility, Integer position);

    boolean delete(String id);

    /** Inserts every document and task in one transaction (the one-time import from the browser). */
    void importAll(List<Doc> docs, List<Task> tasks);

    List<Task> tasks(String projectId);

    Optional<Task> task(String projectId, String taskId);

    void insertTask(Task t);

    void updateTask(Task t);

    boolean deleteTask(String projectId, String taskId);

    List<Comment> comments(String projectId, int limit);

    Optional<Comment> comment(String projectId, long id);

    long addComment(String projectId, String taskId, String author, String authorName, String body);

    boolean deleteComment(String projectId, long id);

    List<FileMeta> files(String projectId);

    Optional<FileMeta> file(String projectId, long id);

    long addFile(String projectId, String name, String mime, long size, String sha256, String author, String authorName);

    boolean deleteFile(String projectId, long id);

    long usedBytes(String projectId);
}
