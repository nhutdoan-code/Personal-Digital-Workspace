package dev.pdw.api.projects;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

class MemProjectStore implements ProjectStore {

    final Map<String, Doc> docs = new LinkedHashMap<>();
    final List<Task> tasks = new ArrayList<>();
    final List<Comment> comments = new ArrayList<>();
    final List<FileMeta> files = new ArrayList<>();

    public int count() { return docs.size(); }
    public List<Doc> all() { return List.copyOf(docs.values()); }
    public List<Doc> byVisibility(String v) { return docs.values().stream().filter(d -> d.visibility().equals(v)).toList(); }
    public Optional<Doc> doc(String id) { return Optional.ofNullable(docs.get(id)); }
    public void upsert(String id, String json, String visibility, Integer position) { docs.put(id, new Doc(id, json, visibility, position == null ? 0 : position, Instant.now())); }
    public boolean delete(String id) { tasks.removeIf(t -> t.projectId().equals(id)); return docs.remove(id) != null; }
    public void importAll(List<Doc> ds, List<Task> ts) { ds.forEach(d -> docs.put(d.id(), d)); tasks.addAll(ts); }
    public List<Task> tasks(String pid) { return tasks.stream().filter(t -> t.projectId().equals(pid)).sorted(Comparator.comparingInt(Task::position)).toList(); }
    public Optional<Task> task(String pid, String tid) { return tasks.stream().filter(t -> t.projectId().equals(pid) && t.id().equals(tid)).findFirst(); }
    public void insertTask(Task t) { tasks.add(t); }
    public void updateTask(Task t) { tasks.replaceAll(x -> x.projectId().equals(t.projectId()) && x.id().equals(t.id()) ? t : x); }
    public boolean deleteTask(String pid, String tid) { return tasks.removeIf(t -> t.projectId().equals(pid) && t.id().equals(tid)); }
    public List<Comment> comments(String pid, int limit) { return comments.stream().filter(c -> c.projectId().equals(pid)).toList().reversed(); }
    public Optional<Comment> comment(String pid, long id) { return comments.stream().filter(c -> c.projectId().equals(pid) && c.id() == id).findFirst(); }
    public long addComment(String pid, String taskId, String author, String name, String body) { long id = comments.size() + 1; comments.add(new Comment(id, pid, taskId, author, name, body, Instant.now())); return id; }
    public boolean deleteComment(String pid, long id) { return comments.removeIf(c -> c.projectId().equals(pid) && c.id() == id); }
    public List<FileMeta> files(String pid) { return files.stream().filter(f -> f.projectId().equals(pid)).toList(); }
    public Optional<FileMeta> file(String pid, long id) { return files.stream().filter(f -> f.projectId().equals(pid) && f.id() == id).findFirst(); }
    public long addFile(String pid, String name, String mime, long size, String sha, String author, String an) { long id = files.size() + 100; files.add(new FileMeta(id, pid, name, mime, size, sha, author, an, Instant.now())); return id; }
    public boolean deleteFile(String pid, long id) { return files.removeIf(f -> f.projectId().equals(pid) && f.id() == id); }
    public long usedBytes(String pid) { return files(pid).stream().mapToLong(FileMeta::size).sum(); }
}
