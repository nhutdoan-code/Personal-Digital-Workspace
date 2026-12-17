package dev.pdw.api.code;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.TimeZone;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Function;
import java.util.regex.Pattern;

import org.eclipse.jgit.lib.PersonIdent;

import dev.pdw.api.access.Audit;
import dev.pdw.api.access.Invites;
import dev.pdw.api.projects.Actor;
import dev.pdw.api.projects.ProjectService;
import dev.pdw.api.projects.ProjectStore;

/**
 * Studio code (v0.4.0): the code of a project, edited in the browser by the owner and the project's
 * collaborators, committed and pushed to the project's GitHub repo.
 *
 * Rules. Everyone in the project (owner, its collaborators) can read every branch, fetch, download a
 * zip and see the log. Edits go to branches: a collaborator works on task branches ("task/…") and never
 * writes the default branch; the owner may write any branch. A collaborator opens a branch only for a
 * task assigned to them. Committing writes the drafts of a branch as one commit, credited to everyone
 * who changed something (Co-authored-by for those with an email), then pushes it. Only the owner
 * connects a repo and merges a branch into the default branch. Every action is logged.
 */
public class CodeService {

    public record Identity(String name, String email) {}
    public record Limits(long maxFileBytes, int maxUploadFiles) {}

    private static final Pattern PATH = Pattern.compile("^(?!/)(?!.*(^|/)\\.\\.?(/|$))(?!\\.git/)(?!.*//)[^\\u0000-\\u001f\\\\:*?\"<>|]{1,400}(?<!/)$");
    private static final Duration EDIT_LOG_EVERY = Duration.ofMinutes(10);

    private final CodeStore store;
    private final GitRepos git;
    private final ProjectService projects;
    private final Invites invites;
    private final Audit audit;
    private final Function<String, String> env;
    private final Identity committer;
    private final Limits limits;
    private final Clock clock;
    /** last time an edit of (actor, project, branch, path) went into the audit log; saves are frequent */
    private final Map<String, Instant> editLogged = new ConcurrentHashMap<>();

    public CodeService(CodeStore store, GitRepos git, ProjectService projects, Invites invites, Audit audit,
                       Function<String, String> env, Identity committer, Limits limits, Clock clock) {
        this.store = store;
        this.git = git;
        this.projects = projects;
        this.invites = invites;
        this.audit = audit;
        this.env = env;
        this.committer = committer;
        this.limits = limits;
        this.clock = clock;
    }

    /* ---------- helpers ---------- */

    /** GITHUB_TOKEN_<PROJECT ID> (upper case, dashes as underscores), else GITHUB_TOKEN. Never leaves the server. */
    String token(String project) {
        String own = env.apply("GITHUB_TOKEN_" + project.toUpperCase(Locale.ROOT).replace('-', '_'));
        return own != null && !own.isBlank() ? own : env.apply("GITHUB_TOKEN");
    }

    private CodeStore.Repo repo(Actor a, String project, String what) {
        projects.check(a, project, what);
        return store.repo(project).filter(r -> git.exists(project)).orElseThrow(() -> new ProjectService.NotFound("repo"));
    }

    private static String branchName(String b) {
        if (b == null || !GitRepos.BRANCH.matcher(b).matches()) throw new ProjectService.Invalid("branch");
        return b;
    }

    private static String path(String p) {
        if (p == null) throw new ProjectService.Invalid("path");
        String s = p.strip().replace('\\', '/');
        while (s.startsWith("./")) s = s.substring(2);
        if (!PATH.matcher(s).matches()) throw new ProjectService.Invalid("path");
        return s;
    }

    /** The branch exists, and this person may change it. */
    private void writable(Actor a, String project, CodeStore.Repo r, String branch) {
        if (git.head(project, branch).isEmpty()) throw new ProjectService.NotFound("branch");
        if (!a.owner() && branch.equals(r.defaultBranch())) throw projects.refuse(a, project, "write " + branch + " (default branch)");
    }

    private Identity identity(Actor a) {
        if (a.owner()) return committer;
        String email = null;
        if (a.id().startsWith("collab:")) {
            try { email = invites.byId(Long.parseLong(a.id().substring(7))).map(Invites.Invite::email).orElse(null); } catch (NumberFormatException ignored) { /* no email */ }
        }
        return new Identity(a.name(), email);
    }

    private PersonIdent person(Identity i) {
        String email = i.email() != null ? i.email() : "noreply@pdw.local";
        return new PersonIdent(i.name(), email, Instant.now(clock), TimeZone.getTimeZone("Asia/Ho_Chi_Minh").toZoneId());
    }

    private void contributed(Actor a, String project, String branch) {
        Identity i = identity(a);
        store.contributed(project, branch, new CodeStore.Contrib(a.id(), i.name(), i.email()));
    }

    /* ---------- status, connect, fetch ---------- */

    public Map<String, Object> status(Actor a, String project) {
        projects.check(a, project, "view code");
        var m = new LinkedHashMap<String, Object>();
        var r = store.repo(project).filter(x -> git.exists(project));
        m.put("connected", r.isPresent());
        m.put("hasToken", token(project) != null && !token(project).isBlank());
        Object repoUrl = projects.data(project).get("repo");
        m.put("projectRepo", repoUrl instanceof String s ? s : null);
        m.put("canConnect", a.owner());
        if (r.isEmpty()) return m;
        m.put("url", r.get().url());
        m.put("defaultBranch", r.get().defaultBranch());
        m.put("fetchedAt", r.get().fetchedAt());
        m.put("lastError", r.get().lastError());
        var tasks = new HashMap<String, String>();
        for (var b : store.branches(project)) tasks.put(b.branch(), b.taskId());
        var list = new ArrayList<Map<String, Object>>();
        for (var b : git.branches(project)) {
            var v = GitRepos.branchView(b);
            v.put("taskId", tasks.get(b.name()));
            v.put("drafts", store.drafts(project, b.name()).size());
            v.put("writable", a.owner() || !b.name().equals(r.get().defaultBranch()));
            list.add(v);
        }
        m.put("branches", list);
        return m;
    }

    public Map<String, Object> connect(Actor a, String project, String url) {
        projects.check(a, project, "connect repo");
        projects.requireOwner(a, project, "connect repo");
        String u = git.cleanUrl(url);
        if (u == null) throw new ProjectService.Invalid("url");
        try {
            String def = git.cloneRepo(project, u, token(project));
            store.removeRepo(project);
            store.saveRepo(project, u, def);
            projects.record(a, project, "code.connect", u, true);
            return status(a, project);
        } catch (GitRepos.GitFailure e) {
            projects.record(a, project, "code.connect", u + " · " + e.getMessage(), false);
            throw new ProjectService.Conflict(e.getMessage());
        }
    }

    public void disconnect(Actor a, String project) {
        projects.check(a, project, "disconnect repo");
        projects.requireOwner(a, project, "disconnect repo");
        store.removeRepo(project);
        git.remove(project);
        projects.record(a, project, "code.disconnect", null, true);
    }

    public Map<String, Object> fetch(Actor a, String project) {
        var r = repo(a, project, "fetch");
        try {
            var diverged = git.fetch(project, r.url(), token(project));
            store.fetched(project, null);
            projects.record(a, project, "code.fetch", diverged.isEmpty() ? null : "diverged: " + String.join(", ", diverged), true);
            var m = new LinkedHashMap<>(status(a, project));
            m.put("diverged", diverged);
            return m;
        } catch (GitRepos.GitFailure e) {
            store.fetched(project, e.getMessage());
            projects.record(a, project, "code.fetch", e.getMessage(), false);
            throw new ProjectService.Conflict(e.getMessage());
        }
    }

    /* ---------- branches ---------- */

    static String slug(String s) {
        String n = java.text.Normalizer.normalize(s == null ? "" : s, java.text.Normalizer.Form.NFD).replaceAll("\\p{M}", "")
            .replace('đ', 'd').replace('Đ', 'D').toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
        return n.length() > 40 ? n.substring(0, 40).replaceAll("-$", "") : n;
    }

    /** Opens (or reuses) the branch of a task, made from the default branch. */
    public Map<String, Object> taskBranch(Actor a, String project, String taskId) {
        var r = repo(a, project, "open task branch");
        ProjectStore.Task t = projects.tasksOf(project).stream().filter(x -> x.id().equals(taskId)).findFirst()
            .orElseThrow(() -> new ProjectService.NotFound("task"));
        if (!a.owner() && !a.id().equals(t.assignee())) throw projects.refuse(a, project, "branch for task " + taskId + " (not assigned to you)");
        for (var b : store.branches(project)) {
            if (taskId.equals(b.taskId()) && git.head(project, b.branch()).isPresent()) return Map.of("branch", b.branch(), "created", false);
        }
        String s = slug(t.title());
        String name = "task/" + slug(t.id()) + (s.isEmpty() ? "" : "-" + s);
        branchName(name);
        git.createBranch(project, name, r.defaultBranch());
        store.addBranch(project, name, taskId, a.id());
        projects.record(a, project, "code.branch", name + " ← " + r.defaultBranch(), true);
        return Map.of("branch", name, "created", true);
    }

    /** For the live editing socket: may this person join the room of this file, and may they change it? */
    public boolean canWrite(Actor a, String project, String branch) {
        var r = repo(a, project, "open live editor");
        branchName(branch);
        if (git.head(project, branch).isEmpty()) throw new ProjectService.NotFound("branch");
        return a.owner() || !branch.equals(r.defaultBranch());
    }

    public static String cleanPath(String p) {
        return path(p);
    }

    /* ---------- files ---------- */

    public List<Map<String, Object>> tree(Actor a, String project, String branch) {
        repo(a, project, "view code");
        branchName(branch);
        var drafts = new HashMap<String, CodeStore.Draft>();
        for (var d : store.drafts(project, branch)) drafts.put(d.path(), d);
        var out = new ArrayList<Map<String, Object>>();
        try {
            for (var f : git.files(project, branch)) {
                var d = drafts.remove(f.path());
                var m = new LinkedHashMap<String, Object>();
                m.put("path", f.path());
                m.put("size", d != null && d.content() != null ? d.content().getBytes(StandardCharsets.UTF_8).length : f.size());
                m.put("status", d == null ? "clean" : d.content() == null ? "deleted" : "modified");
                out.add(m);
            }
        } catch (GitRepos.GitFailure e) {
            throw new ProjectService.NotFound("branch");
        }
        for (var d : drafts.values()) {
            if (d.content() == null) continue;
            out.add(new LinkedHashMap<>(Map.of("path", d.path(), "size", d.content().getBytes(StandardCharsets.UTF_8).length, "status", "added")));
        }
        out.sort((x, y) -> ((String) x.get("path")).compareTo((String) y.get("path")));
        return out;
    }

    public Map<String, Object> read(Actor a, String project, String branch, String p) {
        repo(a, project, "view code");
        branchName(branch);
        String path = path(p);
        var m = new LinkedHashMap<String, Object>();
        m.put("path", path);
        var d = store.draft(project, branch, path);
        if (d.isPresent()) {
            m.put("draft", true);
            m.put("deleted", d.get().content() == null);
            m.put("content", d.get().content() == null ? "" : d.get().content());
            m.put("binary", false);
            m.put("by", d.get().updatedByName());
            return m;
        }
        var b = git.read(project, branch, path, limits.maxFileBytes()).orElseThrow(() -> new ProjectService.NotFound("file"));
        m.put("draft", false);
        m.put("binary", b.binary());
        m.put("content", b.binary() ? "" : new String(b.bytes(), StandardCharsets.UTF_8));
        return m;
    }

    /** Saves the text as a draft; text equal to the committed file drops the draft instead. */
    public Map<String, Object> save(Actor a, String project, String branch, String p, String content) {
        var r = repo(a, project, "edit code");
        branchName(branch);
        String path = path(p);
        writable(a, project, r, branch);
        if (content == null) throw new ProjectService.Invalid("content");
        if (content.getBytes(StandardCharsets.UTF_8).length > limits.maxFileBytes()) throw new ProjectService.Invalid("too_large");
        var committed = git.read(project, branch, path, limits.maxFileBytes());
        if (committed.isPresent() && committed.get().binary()) throw new ProjectService.Invalid("binary");
        boolean same = committed.isPresent() && new String(committed.get().bytes(), StandardCharsets.UTF_8).equals(content);
        if (same) store.dropDraft(project, branch, path);
        else {
            String base = git.blobId(project, branch, path).orElse(null);
            store.putDraft(new CodeStore.Draft(project, branch, path, content, base, null, a.id(), a.owner() ? committer.name() : a.display()));
            contributed(a, project, branch);
        }
        String key = a.id() + "|" + project + "|" + branch + "|" + path;
        Instant now = clock.instant(), last = editLogged.get(key);
        if (last == null || last.plus(EDIT_LOG_EVERY).isBefore(now)) {
            editLogged.put(key, now);
            projects.record(a, project, committed.isPresent() ? "code.edit" : "code.create", branch + ":" + path, true);
        }
        return Map.of("path", path, "draft", !same);
    }

    public void delete(Actor a, String project, String branch, String p) {
        var r = repo(a, project, "delete file");
        branchName(branch);
        String path = path(p);
        writable(a, project, r, branch);
        var base = git.blobId(project, branch, path);
        if (base.isEmpty()) {
            if (!store.dropDraft(project, branch, path)) throw new ProjectService.NotFound("file");
        } else {
            store.putDraft(new CodeStore.Draft(project, branch, path, null, base.get(), null, a.id(), a.owner() ? committer.name() : a.display()));
            contributed(a, project, branch);
        }
        projects.record(a, project, "code.delete", branch + ":" + path, true);
    }

    public void discard(Actor a, String project, String branch, String p) {
        var r = repo(a, project, "discard change");
        branchName(branch);
        String path = path(p);
        writable(a, project, r, branch);
        store.dropDraft(project, branch, path);
        projects.record(a, project, "code.discard", branch + ":" + path, true);
    }

    /** Text files sent from the browser (a folder or several files), saved as drafts. Binary files are skipped. */
    public Map<String, Object> upload(Actor a, String project, String branch, List<Map.Entry<String, byte[]>> files) {
        var r = repo(a, project, "upload code");
        branchName(branch);
        writable(a, project, r, branch);
        if (files.size() > limits.maxUploadFiles()) throw new ProjectService.Invalid("too_many_files");
        int saved = 0;
        var skipped = new ArrayList<String>();
        for (var f : files) {
            String path;
            try { path = path(f.getKey()); } catch (ProjectService.Invalid e) { skipped.add(f.getKey()); continue; }
            if (f.getValue().length > limits.maxFileBytes() || GitRepos.isBinary(f.getValue())) { skipped.add(path); continue; }
            String text = new String(f.getValue(), StandardCharsets.UTF_8);
            var committed = git.read(project, branch, path, limits.maxFileBytes());
            if (committed.isPresent() && !committed.get().binary() && new String(committed.get().bytes(), StandardCharsets.UTF_8).equals(text)) continue;
            store.putDraft(new CodeStore.Draft(project, branch, path, text, git.blobId(project, branch, path).orElse(null), null, a.id(), a.owner() ? committer.name() : a.display()));
            saved++;
        }
        if (saved > 0) contributed(a, project, branch);
        projects.record(a, project, "code.upload", branch + " · " + saved + " file" + (skipped.isEmpty() ? "" : ", skipped " + skipped.size()), true);
        return Map.of("saved", saved, "skipped", skipped);
    }

    /* ---------- changes, commit, merge ---------- */

    public Map<String, Object> changes(Actor a, String project, String branch) {
        repo(a, project, "view changes");
        branchName(branch);
        var list = new ArrayList<Map<String, Object>>();
        var conflicts = new ArrayList<String>();
        for (var d : store.drafts(project, branch)) {
            String now = git.blobId(project, branch, d.path()).orElse(null);
            boolean conflict = !java.util.Objects.equals(now, d.baseBlob());
            if (conflict) conflicts.add(d.path());
            var m = new LinkedHashMap<String, Object>();
            m.put("path", d.path());
            m.put("status", d.content() == null ? "deleted" : d.baseBlob() == null ? "added" : "modified");
            m.put("by", d.updatedByName());
            m.put("at", d.updatedAt());
            m.put("conflict", conflict);
            list.add(m);
        }
        var people = store.contributors(project, branch).stream().map(c -> Map.<String, Object>of("name", c.name(), "hasEmail", c.email() != null)).toList();
        return Map.of("files", list, "contributors", people, "conflicts", conflicts);
    }

    static String message(String title, String description, Identity author, List<CodeStore.Contrib> people) {
        var sb = new StringBuilder(title.strip());
        if (description != null && !description.isBlank()) sb.append("\n\n").append(description.strip());
        var co = new ArrayList<String>();
        var noEmail = new ArrayList<String>();
        for (var c : people) {
            if (c.email() != null && c.email().equalsIgnoreCase(author.email())) continue;
            if (c.email() == null && c.name().equals(author.name())) continue;
            if (c.email() != null) co.add("Co-authored-by: " + c.name() + " <" + c.email() + ">");
            else noEmail.add(c.name());
        }
        if (!noEmail.isEmpty()) sb.append("\n\nCùng làm: ").append(String.join(", ", noEmail));
        if (!co.isEmpty()) sb.append("\n\n").append(String.join("\n", co));
        return sb.append('\n').toString();
    }

    public Map<String, Object> commit(Actor a, String project, String branch, String title, String description) {
        var r = repo(a, project, "commit");
        branchName(branch);
        writable(a, project, r, branch);
        String t = title == null ? "" : title.strip();
        if (t.isEmpty() || t.length() > 120) throw new ProjectService.Invalid("title");
        if (description != null && description.length() > 5000) throw new ProjectService.Invalid("description");
        var drafts = store.drafts(project, branch);
        if (drafts.isEmpty()) throw new ProjectService.Invalid("nothing_to_commit");
        var conflicts = new ArrayList<String>();
        var changes = new LinkedHashMap<String, String>();
        for (var d : drafts) {
            if (!java.util.Objects.equals(git.blobId(project, branch, d.path()).orElse(null), d.baseBlob())) conflicts.add(d.path());
            changes.put(d.path(), d.content());
        }
        if (!conflicts.isEmpty()) {
            projects.record(a, project, "code.commit", branch + " · conflict " + String.join(", ", conflicts), false);
            throw new ProjectService.Conflict("conflict:" + String.join(",", conflicts));
        }
        Identity me = identity(a);
        var people = store.contributors(project, branch);
        String msg = message(t, description, me, people);
        String sha;
        try {
            sha = git.commit(project, branch, changes, msg, person(me), person(committer));
        } catch (GitRepos.GitFailure e) {
            projects.record(a, project, "code.commit", branch + " · " + e.getMessage(), false);
            throw new ProjectService.Conflict(e.getMessage());
        }
        store.clearDrafts(project, branch);
        store.clearContributors(project, branch);
        String pushErr = git.push(project, r.url(), token(project), branch);
        if (pushErr != null) store.fetched(project, "push " + branch + ": " + pushErr);
        projects.record(a, project, "code.commit", branch + " " + sha.substring(0, 7) + " \"" + t + "\" · " + changes.size() + " file" + (pushErr == null ? " · pushed" : " · not pushed: " + pushErr), true);
        var m = new LinkedHashMap<String, Object>();
        m.put("sha", sha);
        m.put("pushed", pushErr == null);
        m.put("pushError", pushErr);
        m.put("message", msg);
        return m;
    }

    public Map<String, Object> push(Actor a, String project, String branch) {
        var r = repo(a, project, "push");
        branchName(branch);
        writable(a, project, r, branch);
        String e = git.push(project, r.url(), token(project), branch);
        projects.record(a, project, "code.push", branch + (e == null ? "" : " · " + e), e == null);
        store.fetched(project, e == null ? null : "push " + branch + ": " + e);
        return e == null ? Map.of("pushed", true) : Map.of("pushed", false, "pushError", e);
    }

    public Map<String, Object> merge(Actor a, String project, String branch) {
        var r = repo(a, project, "merge");
        projects.requireOwner(a, project, "merge " + branch);
        branchName(branch);
        if (branch.equals(r.defaultBranch())) throw new ProjectService.Invalid("branch");
        if (!store.drafts(project, branch).isEmpty()) throw new ProjectService.Invalid("uncommitted");
        var res = git.merge(project, branch, r.defaultBranch(), person(committer));
        if (!res.ok()) {
            projects.record(a, project, "code.merge", branch + " → " + r.defaultBranch() + " · conflict", false);
            return Map.of("merged", false, "conflicts", res.conflicts());
        }
        String e = git.push(project, r.url(), token(project), r.defaultBranch());
        projects.record(a, project, "code.merge", branch + " → " + r.defaultBranch() + " " + res.sha().substring(0, 7) + (e == null ? " · pushed" : " · not pushed: " + e), true);
        var m = new LinkedHashMap<String, Object>();
        m.put("merged", true);
        m.put("sha", res.sha());
        m.put("pushed", e == null);
        m.put("pushError", e);
        return m;
    }

    public List<Map<String, Object>> log(Actor a, String project, String branch) {
        repo(a, project, "view log");
        branchName(branch);
        return git.log(project, branch, 30).stream().map(c -> Map.<String, Object>of("sha", c.sha(), "title", c.title(), "author", c.author(), "at", c.at())).toList();
    }

    public String zip(Actor a, String project, String branch, OutputStream out) throws IOException {
        repo(a, project, "download code");
        branchName(branch);
        var drafts = new HashMap<String, String>();
        for (var d : store.drafts(project, branch)) drafts.put(d.path(), d.content());
        projects.record(a, project, "code.download", branch + (drafts.isEmpty() ? "" : " + " + drafts.size() + " draft"), true);
        String folder = project + "-" + branch.replace('/', '-');
        git.zip(project, branch, drafts, folder, out);
        return folder;
    }

    /** Code actions of the project, newest first: who did what, like a document's activity. */
    public List<Map<String, Object>> activity(Actor a, String project) {
        projects.check(a, project, "view code activity");
        return audit.find(new Audit.Query(null, project, null, null, 1000)).stream()
            .filter(e -> e.action().startsWith("code."))
            .limit(200)
            .<Map<String, Object>>map(e -> {
                var m = new LinkedHashMap<String, Object>();
                m.put("at", e.at());
                m.put("who", e.actor().equals("owner") ? committer.name() : Optional.ofNullable(e.name()).orElse(e.actor()));
                m.put("action", e.action());
                m.put("target", e.target());
                m.put("ok", e.ok());
                return m;
            }).toList();
    }
}
