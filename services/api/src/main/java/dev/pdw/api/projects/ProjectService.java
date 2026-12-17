package dev.pdw.api.projects;

import java.io.IOException;
import java.io.InputStream;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

import dev.pdw.api.access.Audit;
import dev.pdw.api.access.Invites;
import tools.jackson.databind.ObjectMapper;

/**
 * Projects on the server (v0.3.0) and what a collaborator may do in the one project of their invite.
 *
 * Owner: everything. Collaborator: view the project, its tasks, comments and files; take an unassigned
 * task or let go of their own; change the status of tasks assigned to them; comment and delete their
 * own comments; upload files and delete their own; download files; report tool use. Nothing else:
 * no editing the project or its docs, no creating or deleting tasks, no other project. Every
 * collaborator action, allowed or refused, goes into the audit log with their name.
 */
public class ProjectService {

    public static class Denied extends RuntimeException { public Denied(String m) { super(m); } }
    public static class NotFound extends RuntimeException { public NotFound(String m) { super(m); } }
    public static class Invalid extends RuntimeException { public Invalid(String m) { super(m); } }
    public static class Conflict extends RuntimeException { public Conflict(String m) { super(m); } }

    public record Limits(long maxFileBytes, long maxProjectBytes) {}

    private static final Pattern ID = Pattern.compile("^[a-z0-9][a-z0-9-]{0,79}$");
    private static final Set<String> STATUS = Set.of("todo", "doing", "done");
    private static final Set<String> VIS = Set.of("public", "draft", "private");
    /** Tools a collaborator can report using; anything else is refused (and logged). */
    public static final Set<String> TOOLS = Set.of("img-convert", "img-resize", "text-extract", "md-html", "table-convert", "pdf-merge", "pdf-split", "img-pdf", "data-analyze");
    private static final int MAX_DOC = 1_000_000, MAX_PROJECTS = 500, MAX_TASKS = 2000;

    private final ProjectStore store;
    private final Invites invites;
    private final Blobs blobs;
    private final Audit audit;
    private final ObjectMapper json;
    private final Clock clock;
    private final Limits limits;

    public ProjectService(ProjectStore store, Invites invites, Blobs blobs, Audit audit, ObjectMapper json, Clock clock, Limits limits) {
        this.store = store;
        this.invites = invites;
        this.blobs = blobs;
        this.audit = audit;
        this.json = json;
        this.clock = clock;
        this.limits = limits;
    }

    public Limits limits() {
        return limits;
    }

    /* ---------- permission helpers ---------- */

    private void log(Actor a, String project, String action, String target, boolean ok) {
        audit.log(a.id(), a.owner() ? null : a.name(), project, action, target, ok);
    }

    private Denied deny(Actor a, String project, String what) {
        log(a, project, "access.denied", what, false);
        return new Denied(what);
    }

    private void ownerOnly(Actor a, String project, String what) {
        if (!a.owner()) throw deny(a, project, what);
    }

    /** The project must exist and, for a collaborator, be the one their invite names. */
    private ProjectStore.Doc reach(Actor a, String id, String what) {
        if (!a.owner() && !a.project().equals(id)) throw deny(a, id, what + " (outside invite)");
        return store.doc(id).orElseThrow(() -> new NotFound("project"));
    }

    /* ---------- for other services working inside a project (v0.4.0 code) ---------- */

    /** Same rule as every project route: the project exists and a collaborator may only reach theirs. Refusals are logged. */
    public ProjectStore.Doc check(Actor a, String id, String what) {
        return reach(a, id, what);
    }

    public void requireOwner(Actor a, String project, String what) {
        ownerOnly(a, project, what);
    }

    public void record(Actor a, String project, String action, String target, boolean ok) {
        log(a, project, action, target, ok);
    }

    public Denied refuse(Actor a, String project, String what) {
        return deny(a, project, what);
    }

    public List<ProjectStore.Task> tasksOf(String id) {
        return store.tasks(id);
    }

    public Map<String, Object> data(String id) {
        return store.doc(id).map(d -> parse(d.json())).orElseThrow(() -> new NotFound("project"));
    }

    /* ---------- projects ---------- */

    @SuppressWarnings("unchecked")
    private Map<String, Object> parse(String s) {
        return json.readValue(s, Map.class);
    }

    private Map<String, Object> taskView(ProjectStore.Task t) {
        var m = new LinkedHashMap<String, Object>();
        m.put("id", t.id());
        m.put("title", t.title());
        m.put("status", t.status());
        m.put("created", t.created().toString());
        m.put("assignee", t.assignee());
        m.put("assigneeName", t.assigneeName());
        return m;
    }

    private Map<String, Object> full(ProjectStore.Doc d) {
        var m = parse(d.json());
        m.put("id", d.id());
        m.put("visibility", d.visibility());
        m.put("tasks", store.tasks(d.id()).stream().map(this::taskView).toList());
        return m;
    }

    public List<Map<String, Object>> list(Actor a) {
        ownerOnly(a, null, "list projects");
        return store.all().stream().map(this::full).toList();
    }

    /** Public site: projects marked public, without tasks or internal docs and doc pages (those are never public). */
    public List<Map<String, Object>> publicList() {
        return store.byVisibility("public").stream().map(d -> {
            var m = parse(d.json());
            m.remove("docs");
            m.remove("pages");
            m.put("id", d.id());
            m.put("visibility", "public");
            m.put("tasks", List.of());
            return m;
        }).toList();
    }

    public Map<String, Object> view(Actor a, String id) {
        var d = reach(a, id, "view project");
        var m = full(d);
        if (!a.owner()) log(a, id, "project.view", null, true);
        m.put("members", members(id));
        return m;
    }

    /** Owner plus the collaborators whose invites are active for this project. */
    public List<Map<String, Object>> members(String id) {
        var out = new ArrayList<Map<String, Object>>();
        out.add(Map.of("id", "owner", "name", Actor.OWNER.name(), "role", "owner"));
        var now = clock.instant();
        for (var i : invites.all()) {
            if (i.activeAt(now) && i.allows(id)) out.add(Map.of("id", "collab:" + i.id(), "name", i.displayName(), "role", "collab"));
        }
        return out;
    }

    private String clean(String id, Map<String, Object> data) {
        if (id == null || !ID.matcher(id).matches()) throw new Invalid("id");
        Object name = data.get("name");
        if (!(name instanceof String n) || n.isBlank()) throw new Invalid("name");
        var copy = new LinkedHashMap<>(data);
        copy.remove("tasks");
        copy.remove("members");
        copy.put("id", id);
        String s = json.writeValueAsString(copy);
        if (s.length() > MAX_DOC) throw new Invalid("too_large");
        return s;
    }

    private static String vis(Map<String, Object> data) {
        Object v = data.get("visibility");
        return v instanceof String s && VIS.contains(s) ? s : "private";
    }

    /** Owner saves the project document (anything but tasks). Creates it if new. */
    public void save(Actor a, String id, Map<String, Object> data) {
        if (!a.owner()) throw deny(a, id, "edit project");
        boolean isNew = store.doc(id).isEmpty();
        if (isNew && store.count() >= MAX_PROJECTS) throw new Invalid("too_many");
        store.upsert(id, clean(id, data), vis(data), null);
        if (isNew) log(a, id, "project.create", String.valueOf(data.get("name")), true);
    }

    public void delete(Actor a, String id) {
        if (!a.owner()) throw deny(a, id, "delete project");
        if (!store.delete(id)) throw new NotFound("project");
        log(a, id, "project.delete", id, true);
    }

    /** One-time move of the browser's projects to the server. Refused once the server has any. */
    @SuppressWarnings("unchecked")
    public int importAll(Actor a, List<Map<String, Object>> projects) {
        ownerOnly(a, null, "import projects");
        if (store.count() > 0) throw new Conflict("not_empty");
        if (projects == null || projects.isEmpty() || projects.size() > MAX_PROJECTS) throw new Invalid("projects");
        var docs = new ArrayList<ProjectStore.Doc>();
        var tasks = new ArrayList<ProjectStore.Task>();
        var ids = new HashSet<String>();
        int pos = 0;
        for (var p : projects) {
            String id = p.get("id") instanceof String s ? s : null;
            if (!ids.add(String.valueOf(id))) throw new Invalid("duplicate id " + id);
            docs.add(new ProjectStore.Doc(id, clean(id, p), vis(p), pos++, clock.instant()));
            int tpos = 0;
            var taskIds = new HashSet<String>();
            Object ts = p.get("tasks");
            if (ts instanceof List<?> list) {
                if (list.size() > MAX_TASKS) throw new Invalid("too_many_tasks");
                for (Object o : list) {
                    if (!(o instanceof Map<?, ?> raw)) continue;
                    var t = (Map<String, Object>) raw;
                    String tid = t.get("id") instanceof String s && !s.isBlank() && s.length() <= 80 ? s : newTaskId();
                    if (!taskIds.add(tid)) tid = newTaskId();
                    String title = title(t.get("title"));
                    String status = t.get("status") instanceof String s && STATUS.contains(s) ? s : "todo";
                    LocalDate created = date(t.get("created"));
                    tasks.add(new ProjectStore.Task(tid, id, title, status, null, null, created, "owner", tpos++));
                }
            }
        }
        store.importAll(docs, tasks);
        log(a, null, "project.import", docs.size() + " projects, " + tasks.size() + " tasks", true);
        return docs.size();
    }

    private static String title(Object o) {
        String t = o instanceof String s ? s.strip() : "";
        if (t.isEmpty() || t.length() > 300) throw new Invalid("title");
        return t;
    }

    private LocalDate date(Object o) {
        try { return o instanceof String s ? LocalDate.parse(s.length() > 10 ? s.substring(0, 10) : s) : LocalDate.now(clock); }
        catch (RuntimeException e) { return LocalDate.now(clock); }
    }

    private static String newTaskId() {
        return "t-" + UUID.randomUUID().toString().substring(0, 12);
    }

    /* ---------- tasks ---------- */

    public Map<String, Object> addTask(Actor a, String pid, String title) {
        reach(a, pid, "create task");
        if (!a.owner()) throw deny(a, pid, "create task");
        var existing = store.tasks(pid);
        if (existing.size() >= MAX_TASKS) throw new Invalid("too_many_tasks");
        int pos = existing.stream().mapToInt(ProjectStore.Task::position).max().orElse(-1) + 1;
        var t = new ProjectStore.Task(newTaskId(), pid, title(title), "todo", null, null, LocalDate.now(clock), a.id(), pos);
        store.insertTask(t);
        return taskView(t);
    }

    /**
     * Patch a task. Owner: title, status, assignee (null, "owner" or "collab:<id>" of an active invite on this project).
     * Collaborator: assignee "me" to take an unassigned task, null to let go of their own; status only on their own tasks.
     */
    public Map<String, Object> updateTask(Actor a, String pid, String tid, Map<String, Object> patch) {
        reach(a, pid, "update task");
        var t = store.task(pid, tid).orElseThrow(() -> new NotFound("task"));
        String title = t.title(), status = t.status(), assignee = t.assignee(), assigneeName = t.assigneeName();
        String what = "task \"" + t.title() + "\"";
        if (patch.containsKey("title")) {
            if (!a.owner()) throw deny(a, pid, "rename " + what);
            title = title(patch.get("title"));
        }
        if (patch.containsKey("assignee")) {
            Object v = patch.get("assignee");
            if (a.owner()) {
                if (v == null) { assignee = null; assigneeName = null; }
                else if ("owner".equals(v) || "me".equals(v)) { assignee = "owner"; assigneeName = Actor.OWNER.name(); }
                else {
                    var m = members(pid).stream().filter(x -> x.get("id").equals(v)).findFirst().orElseThrow(() -> new Invalid("assignee"));
                    assignee = (String) m.get("id");
                    assigneeName = (String) m.get("name");
                }
            } else if ("me".equals(v) || a.id().equals(v)) {
                if (t.assignee() != null && !a.id().equals(t.assignee())) throw deny(a, pid, "take " + what + " (assigned to " + t.assigneeName() + ")");
                assignee = a.id();
                assigneeName = a.display();
            } else if (v == null) {
                if (!a.id().equals(t.assignee())) throw deny(a, pid, "release " + what + " (not theirs)");
                assignee = null;
                assigneeName = null;
            } else {
                throw deny(a, pid, "assign " + what + " to " + v);
            }
        }
        if (patch.containsKey("status")) {
            Object v = patch.get("status");
            if (!(v instanceof String s) || !STATUS.contains(s)) throw new Invalid("status");
            if (!a.owner() && !a.id().equals(assignee)) throw deny(a, pid, "change status of " + what + " (not theirs)");
            status = s;
        }
        var next = t.with(title, status, assignee, assigneeName);
        store.updateTask(next);
        if (!a.owner()) {
            if (!java.util.Objects.equals(t.assignee(), assignee)) log(a, pid, assignee == null ? "task.release" : "task.take", t.title(), true);
            if (!t.status().equals(status)) log(a, pid, "task.status", t.title() + ": " + t.status() + " → " + status, true);
        }
        return taskView(next);
    }

    public void deleteTask(Actor a, String pid, String tid) {
        reach(a, pid, "delete task");
        if (!a.owner()) throw deny(a, pid, "delete task " + tid);
        if (!store.deleteTask(pid, tid)) throw new NotFound("task");
    }

    /* ---------- comments ---------- */

    private static Map<String, Object> commentView(ProjectStore.Comment c) {
        var m = new LinkedHashMap<String, Object>();
        m.put("id", c.id());
        m.put("taskId", c.taskId());
        m.put("author", c.author());
        m.put("authorName", c.authorName());
        m.put("body", c.body());
        m.put("createdAt", c.createdAt());
        return m;
    }

    public List<Map<String, Object>> comments(Actor a, String pid) {
        reach(a, pid, "read comments");
        return store.comments(pid, 500).stream().map(ProjectService::commentView).toList();
    }

    public Map<String, Object> comment(Actor a, String pid, String taskId, String body) {
        reach(a, pid, "comment");
        String b = body == null ? "" : body.strip();
        if (b.isEmpty() || b.length() > 4000) throw new Invalid("body");
        if (taskId != null && store.task(pid, taskId).isEmpty()) throw new Invalid("task");
        long id = store.addComment(pid, taskId, a.id(), a.display(), b);
        if (!a.owner()) log(a, pid, "comment.add", "#" + id + " " + (b.length() > 80 ? b.substring(0, 80) + "…" : b), true);
        return commentView(store.comment(pid, id).orElseThrow());
    }

    public void deleteComment(Actor a, String pid, long id) {
        reach(a, pid, "delete comment");
        var c = store.comment(pid, id).orElseThrow(() -> new NotFound("comment"));
        if (!a.owner() && !a.id().equals(c.author())) throw deny(a, pid, "delete comment #" + id + " by " + c.authorName());
        store.deleteComment(pid, id);
        if (!a.owner()) log(a, pid, "comment.delete", "#" + id, true);
    }

    /* ---------- files ---------- */

    private static Map<String, Object> fileView(ProjectStore.FileMeta f) {
        var m = new LinkedHashMap<String, Object>();
        m.put("id", f.id());
        m.put("name", f.name());
        m.put("mime", f.mime());
        m.put("size", f.size());
        m.put("sha256", f.sha256());
        m.put("author", f.author());
        m.put("authorName", f.authorName());
        m.put("createdAt", f.createdAt());
        return m;
    }

    public Map<String, Object> files(Actor a, String pid) {
        reach(a, pid, "list files");
        var m = new LinkedHashMap<String, Object>();
        m.put("files", store.files(pid).stream().map(ProjectService::fileView).toList());
        m.put("used", store.usedBytes(pid));
        m.put("maxFile", limits.maxFileBytes());
        m.put("maxProject", limits.maxProjectBytes());
        return m;
    }

    /** Keeps letters (any script), digits, spaces and . _ - ( ); never a path. */
    static String fileName(String raw) {
        String n = raw == null ? "" : raw.replace('\\', '/');
        n = n.substring(n.lastIndexOf('/') + 1);
        n = n.replaceAll("[\\p{Cntrl}<>:\"|?*]", "").strip();
        while (n.startsWith(".")) n = n.substring(1);
        if (n.isBlank()) n = "file";
        return n.length() > 200 ? n.substring(n.length() - 200) : n;
    }

    static String mime(String declared, String name) {
        String m = declared == null ? "" : declared.toLowerCase(Locale.ROOT).strip();
        return m.matches("^[a-z0-9.+-]+/[a-z0-9.+-]+$") && m.length() <= 100 ? m : "application/octet-stream";
    }

    public Map<String, Object> upload(Actor a, String pid, String rawName, String declaredMime, InputStream in) throws IOException {
        reach(a, pid, "upload file");
        String name = fileName(rawName);
        long room = limits.maxProjectBytes() - store.usedBytes(pid);
        if (room <= 0) { log(a, pid, "file.upload", name + " (project full)", false); throw new Invalid("project_full"); }
        Blobs.Staged s;
        try {
            s = blobs.stage(in, Math.min(limits.maxFileBytes(), room));
        } catch (Blobs.TooLarge e) {
            log(a, pid, "file.upload", name + " (too large)", false);
            throw new Invalid("too_large");
        }
        long id;
        try {
            id = store.addFile(pid, name, mime(declaredMime, name), s.size(), s.sha256(), a.id(), a.display());
            blobs.commit(s, id);
        } catch (IOException | RuntimeException e) {
            blobs.discard(s);
            throw e;
        }
        log(a, pid, "file.upload", "#" + id + " " + name + " (" + s.size() + " B, sha256 " + s.sha256().substring(0, 12) + ")", true);
        return fileView(store.file(pid, id).orElseThrow());
    }

    public record Download(ProjectStore.FileMeta meta, java.nio.file.Path path) {}

    public Download download(Actor a, String pid, long id) {
        reach(a, pid, "download file");
        var f = store.file(pid, id).orElseThrow(() -> new NotFound("file"));
        if (!a.owner()) log(a, pid, "file.download", "#" + id + " " + f.name(), true);
        return new Download(f, blobs.path(id));
    }

    public void deleteFile(Actor a, String pid, long id) {
        reach(a, pid, "delete file");
        var f = store.file(pid, id).orElseThrow(() -> new NotFound("file"));
        if (!a.owner() && !a.id().equals(f.author())) throw deny(a, pid, "delete file #" + id + " " + f.name() + " by " + f.authorName());
        store.deleteFile(pid, id); // the bytes stay on disk so the audit trail can still be checked
        log(a, pid, "file.delete", "#" + id + " " + f.name(), true);
    }

    /* ---------- tools ---------- */

    /** Tools run in the collaborator's browser; they report each use so the owner can review it. */
    public void toolUsed(Actor a, String tool, String detail) {
        String d = detail == null ? "" : detail.replaceAll("\\p{Cntrl}", " ").strip();
        if (d.length() > 200) d = d.substring(0, 200);
        if (tool == null || !TOOLS.contains(tool)) throw deny(a, a.project(), "unknown tool " + tool);
        if (!a.owner()) log(a, a.project(), "tool.use", tool + (d.isEmpty() ? "" : ": " + d), true);
    }
}
