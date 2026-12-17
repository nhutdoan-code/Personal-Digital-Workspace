package dev.pdw.api.projects;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.zip.ZipInputStream;

import org.eclipse.jgit.api.Git;
import org.eclipse.jgit.lib.Constants;
import org.eclipse.jgit.revwalk.RevCommit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import dev.pdw.api.access.Invites;
import dev.pdw.api.code.CodeService;
import dev.pdw.api.code.CodeStore;
import dev.pdw.api.code.GitRepos;
import tools.jackson.databind.json.JsonMapper;

/** Studio code (v0.4.0) against a real git repository on disk standing in for GitHub. */
@SuppressWarnings("unchecked")
class CodeServiceTest {

    static class MemCodeStore implements CodeStore {
        Repo repo;
        final List<Branch> branches = new ArrayList<>();
        final Map<String, Draft> drafts = new HashMap<>();
        final Map<String, Contrib> contribs = new HashMap<>();
        static String k(String p, String b, String x) { return p + "|" + b + "|" + x; }
        public Optional<Repo> repo(String p) { return Optional.ofNullable(repo); }
        public void saveRepo(String p, String url, String def) { repo = new Repo(p, url, def, Instant.now(), Instant.now(), null); }
        public void fetched(String p, String e) {}
        public void removeRepo(String p) { repo = null; drafts.clear(); contribs.clear(); branches.clear(); }
        public List<Branch> branches(String p) { return branches; }
        public void addBranch(String p, String b, String t, String by) { branches.add(new Branch(p, b, t, by, Instant.now())); }
        public List<Draft> drafts(String p, String b) { return drafts.values().stream().filter(d -> d.branch().equals(b)).sorted((x, y) -> x.path().compareTo(y.path())).toList(); }
        public Optional<Draft> draft(String p, String b, String x) { return Optional.ofNullable(drafts.get(k(p, b, x))); }
        public void putDraft(Draft d) {
            var old = drafts.get(k(d.projectId(), d.branch(), d.path()));
            drafts.put(k(d.projectId(), d.branch(), d.path()), new Draft(d.projectId(), d.branch(), d.path(), d.content(), old != null ? old.baseBlob() : d.baseBlob(), Instant.now(), d.updatedBy(), d.updatedByName()));
        }
        public boolean dropDraft(String p, String b, String x) { return drafts.remove(k(p, b, x)) != null; }
        public void clearDrafts(String p, String b) { drafts.values().removeIf(d -> d.branch().equals(b)); }
        public void contributed(String p, String b, Contrib c) { contribs.put(b + "|" + c.actor(), c); }
        public List<Contrib> contributors(String p, String b) { return contribs.entrySet().stream().filter(e -> e.getKey().startsWith(b + "|")).map(Map.Entry::getValue).toList(); }
        public void clearContributors(String p, String b) { contribs.keySet().removeIf(x -> x.startsWith(b + "|")); }
    }

    static class TwoInvites implements Invites {
        final Invite minh = new Invite(7, "Bạn nhóm", List.of(new Scope("zenith", "Zenith")), Instant.EPOCH, Instant.parse("2100-01-01T00:00:00Z"), null, null, 0, "minh@example.com", "Minh");
        final Invite lan = new Invite(9, "Lan", List.of(new Scope("zenith", "Zenith")), Instant.EPOCH, Instant.parse("2100-01-01T00:00:00Z"), null, null, 0, null, "Lan");
        public long create(String l, String m, String h, List<Scope> p, Instant e) { return 0; }
        public Optional<Invite> byKeyHash(String h) { return Optional.empty(); }
        public Optional<Invite> byId(long id) { return id == 7 ? Optional.of(minh) : id == 9 ? Optional.of(lan) : Optional.empty(); }
        public List<Invite> all() { return List.of(minh, lan); }
        public boolean revoke(long id) { return false; }
        public void used(long id) {}
        public void setPerson(long id, String person) {}
    }

    @TempDir Path tmp;
    Path remote;
    MemCodeStore store;
    ProjectServiceTest.MemAudit audit;
    ProjectService projects;
    CodeService code;
    final Actor owner = Actor.OWNER;
    final Actor minh = new Actor("collab:7", "Minh", "zenith", "Bạn nhóm");
    final Actor lan = new Actor("collab:9", "Lan", "zenith", "Lan");
    final Actor outsider = new Actor("collab:8", "Khách", "phonenest", "Khách");

    @BeforeEach
    void setUp() throws Exception {
        // "GitHub": a normal repo with two files on main
        remote = tmp.resolve("remote");
        try (Git g = Git.init().setDirectory(remote.toFile()).setInitialBranch("main").call()) {
            Files.writeString(remote.resolve("README.md"), "# Zenith\n");
            Files.createDirectories(remote.resolve("src"));
            Files.writeString(remote.resolve("src/app.js"), "console.log('hi')\n");
            g.add().addFilepattern(".").call();
            g.commit().setSign(false).setMessage("init").setAuthor("Lion", "lion@example.com").setCommitter("Lion", "lion@example.com").call();
            // a non-bare remote refuses pushes to its checked-out branch; let it accept them for the test
            g.getRepository().getConfig().setString("receive", null, "denyCurrentBranch", "ignore");
            g.getRepository().getConfig().save();
        }
        store = new MemCodeStore();
        audit = new ProjectServiceTest.MemAudit();
        var pstore = new MemProjectStore();
        projects = new ProjectService(pstore, new TwoInvites(), new Blobs(tmp.resolve("files")), audit, JsonMapper.builder().build(),
            Clock.fixed(Instant.parse("2026-12-17T00:00:00Z"), ZoneOffset.UTC), new ProjectService.Limits(1000, 1500));
        projects.importAll(owner, List.of(
            Map.of("id", "zenith", "name", "Zenith", "tasks", List.of(
                Map.of("id", "t1", "title", "Viết API đăng nhập", "status", "todo", "created", "2026-12-01"),
                Map.of("id", "t2", "title", "Vẽ sơ đồ", "status", "todo", "created", "2026-12-01"))),
            Map.of("id", "phonenest", "name", "PhoneNest")));
        var git = new GitRepos(tmp.resolve("repos"), true, 50_000_000);
        code = new CodeService(store, git, projects, new TwoInvites(), audit, k -> null,
            new CodeService.Identity("NHUTDOAN", "owner@example.com"), new CodeService.Limits(100_000, 100), Clock.systemUTC());
        code.connect(owner, "zenith", remote.toString());
    }

    @Test
    void onlyTheOwnerConnectsAndOnlyGithubUrls() {
        assertThatThrownBy(() -> code.connect(minh, "zenith", remote.toString())).isInstanceOf(ProjectService.Denied.class);
        var strict = new GitReposProbe();
        assertThat(strict.git.cleanUrl("https://github.com/nhutdoan/pdw")).isEqualTo("https://github.com/nhutdoan/pdw.git");
        assertThat(strict.git.cleanUrl("https://evil.example.com/x/y")).isNull();
        assertThat(strict.git.cleanUrl("/tmp/repo")).isNull();
        assertThat(code.status(owner, "zenith")).containsEntry("connected", true).containsEntry("defaultBranch", "main");
    }

    class GitReposProbe {
        final GitRepos git;
        GitReposProbe() { try { git = new GitRepos(tmp.resolve("strict"), false, 1); } catch (Exception e) { throw new RuntimeException(e); } }
    }

    @Test
    void collaboratorsWorkOnTheirTaskBranchNeverOnMain() {
        assertThatThrownBy(() -> code.save(minh, "zenith", "main", "src/app.js", "x")).isInstanceOf(ProjectService.Denied.class);
        assertThatThrownBy(() -> code.taskBranch(minh, "zenith", "t1")).isInstanceOf(ProjectService.Denied.class); // not assigned yet
        projects.updateTask(minh, "zenith", "t1", Map.of("assignee", "me"));
        String b = (String) code.taskBranch(minh, "zenith", "t1").get("branch");
        assertThat(b).isEqualTo("task/t1-viet-api-dang-nhap");
        assertThat(code.taskBranch(minh, "zenith", "t1")).containsEntry("created", false);
        assertThatThrownBy(() -> code.status(outsider, "zenith")).isInstanceOf(ProjectService.Denied.class);
        assertThatThrownBy(() -> code.save(minh, "zenith", b, "../etc/passwd", "x")).isInstanceOf(ProjectService.Invalid.class);
        assertThatThrownBy(() -> code.save(minh, "zenith", b, ".git/config", "x")).isInstanceOf(ProjectService.Invalid.class);
    }

    @Test
    void commitCreditsEveryoneAndPushes() throws Exception {
        projects.updateTask(minh, "zenith", "t1", Map.of("assignee", "me"));
        String b = (String) code.taskBranch(minh, "zenith", "t1").get("branch");
        code.save(minh, "zenith", b, "src/app.js", "console.log('login')\n");
        code.save(lan, "zenith", b, "src/login.js", "export const login = () => true\n");
        code.save(owner, "zenith", b, "README.md", "# Zenith\n");          // same as committed: no draft
        assertThat((List<?>) code.changes(owner, "zenith", b).get("files")).hasSize(2);
        assertThat(code.tree(minh, "zenith", b)).extracting(m -> m.get("path") + ":" + m.get("status"))
            .containsExactly("README.md:clean", "src/app.js:modified", "src/login.js:added");

        var res = code.commit(minh, "zenith", b, "Đăng nhập", "Thêm hàm login");
        assertThat(res.get("pushed")).isEqualTo(true);
        assertThat((String) res.get("message")).contains("Đăng nhập\n\nThêm hàm login").contains("Cùng làm: Lan").doesNotContain("Co-authored-by: Minh");
        assertThat((List<?>) code.changes(owner, "zenith", b).get("files")).isEmpty();

        try (Git g = Git.open(remote.toFile())) {
            RevCommit c = g.log().add(g.getRepository().resolve(Constants.R_HEADS + b)).setMaxCount(1).call().iterator().next();
            assertThat(c.getAuthorIdent().getName()).isEqualTo("Minh");
            assertThat(c.getAuthorIdent().getEmailAddress()).isEqualTo("minh@example.com");
            assertThat(c.getCommitterIdent().getName()).isEqualTo("NHUTDOAN");
        }
        // the owner merges it into main, which is pushed too
        assertThatThrownBy(() -> code.merge(minh, "zenith", b)).isInstanceOf(ProjectService.Denied.class);
        assertThat(code.merge(owner, "zenith", b)).containsEntry("merged", true).containsEntry("pushed", true);
        try (Git g = Git.open(remote.toFile())) {
            var tree = g.getRepository().resolve("refs/heads/main^{tree}");
            assertThat(tree).isNotNull();
        }
        assertThat(audit.rows).extracting(e -> e.action()).contains("code.connect", "code.branch", "code.edit", "code.create", "code.commit", "code.merge");
    }

    @Test
    void coAuthorsNeedAnEmailAndConflictsAreCaught() throws Exception {
        projects.updateTask(minh, "zenith", "t1", Map.of("assignee", "me"));
        String b = (String) code.taskBranch(minh, "zenith", "t1").get("branch");
        code.save(lan, "zenith", b, "src/app.js", "// Lan\n");
        var res = code.commit(owner, "zenith", b, "Sửa app", null);
        assertThat((String) res.get("message")).contains("Cùng làm: Lan").doesNotContain("Co-authored-by");
        code.save(minh, "zenith", b, "src/x.js", "1\n");
        assertThat((String) code.commit(owner, "zenith", b, "Thêm x", null).get("message")).contains("Co-authored-by: Minh <minh@example.com>");

        // someone pushes to the branch from VS Code; a draft made before that is a conflict
        code.save(minh, "zenith", b, "src/app.js", "// Minh draft\n");
        try (Git g = Git.open(remote.toFile())) {
            g.checkout().setName(b).call();
            Files.writeString(remote.resolve("src/app.js"), "// from VS Code\n");
            g.add().addFilepattern(".").call();
            g.commit().setSign(false).setMessage("vs code").setAuthor("Minh", "minh@example.com").setCommitter("Minh", "minh@example.com").call();
            g.checkout().setName("main").call();
        }
        code.fetch(minh, "zenith");
        assertThat((List<Object>) code.changes(minh, "zenith", b).get("conflicts")).containsExactly("src/app.js");
        assertThatThrownBy(() -> code.commit(minh, "zenith", b, "x", null)).isInstanceOf(ProjectService.Conflict.class);
        code.discard(minh, "zenith", b, "src/app.js");
        assertThat(code.read(minh, "zenith", b, "src/app.js").get("content")).isEqualTo("// from VS Code\n");
    }

    @Test
    void zipHasTheBranchWithDrafts() throws Exception {
        code.save(owner, "zenith", "main", "NEW.md", "mới\n");
        var out = new ByteArrayOutputStream();
        code.zip(minh, "zenith", "main", out);
        var names = new ArrayList<String>();
        try (var z = new ZipInputStream(new java.io.ByteArrayInputStream(out.toByteArray()), StandardCharsets.UTF_8)) {
            for (var e = z.getNextEntry(); e != null; e = z.getNextEntry()) names.add(e.getName());
        }
        assertThat(names).contains("zenith-main/README.md", "zenith-main/src/app.js", "zenith-main/NEW.md");
    }
}
