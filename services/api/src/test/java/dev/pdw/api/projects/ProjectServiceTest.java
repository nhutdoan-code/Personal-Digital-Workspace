package dev.pdw.api.projects;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import dev.pdw.api.access.Audit;
import dev.pdw.api.access.Invites;
import tools.jackson.databind.json.JsonMapper;

class ProjectServiceTest {

    static class MemAudit implements Audit {
        final List<Entry> rows = new ArrayList<>();
        public void log(String actor, String name, String project, String action, String target, boolean ok) { rows.add(new Entry(rows.size() + 1, Instant.now(), actor, name, project, action, target, ok)); }
        public List<Entry> find(Query q) { return rows.reversed(); }
    }

    static class OneInvite implements Invites {
        final Invite inv = new Invite(7, "Thầy hướng dẫn", List.of(new Scope("zenith", "Zenith")), Instant.EPOCH, Instant.parse("2100-01-01T00:00:00Z"), null, null, 0, null, null);
        public long create(String l, String m, String h, List<Scope> p, Instant e) { return 7; }
        public java.util.Optional<Invite> byKeyHash(String h) { return java.util.Optional.empty(); }
        public java.util.Optional<Invite> byId(long id) { return id == 7 ? java.util.Optional.of(inv) : java.util.Optional.empty(); }
        public List<Invite> all() { return List.of(inv); }
        public boolean revoke(long id) { return false; }
        public void used(long id) {}
        public void setPerson(long id, String person) {}
    }

    @TempDir Path dir;
    MemProjectStore store;
    MemAudit audit;
    ProjectService svc;
    final Actor owner = Actor.OWNER;
    final Actor collab = new Actor("collab:7", "Minh", "zenith", "Thầy hướng dẫn");
    final Actor other = new Actor("collab:8", "Lan", "phonenest", "Lan");

    @BeforeEach
    void setUp() throws Exception {
        store = new MemProjectStore();
        audit = new MemAudit();
        svc = new ProjectService(store, new OneInvite(), new Blobs(dir), audit, JsonMapper.builder().build(),
            Clock.fixed(Instant.parse("2026-12-17T00:00:00Z"), ZoneOffset.UTC), new ProjectService.Limits(1000, 1500));
        svc.importAll(owner, List.of(
            Map.of("id", "zenith", "name", "Zenith", "visibility", "public", "docs", "# Zenith",
                "pages", List.of(Map.of("id", "doc-1", "title", "Quy ước", "body", "nội bộ")), "tasks", List.of(
                Map.of("id", "t1", "title", "Viết API", "status", "todo", "created", "2026-12-01"),
                Map.of("id", "t2", "title", "Vẽ sơ đồ", "status", "doing", "created", "2026-12-02"))),
            Map.of("id", "phonenest", "name", "PhoneNest", "visibility", "private", "tasks", List.of())));
    }

    @Test
    void importIsOneTimeAndKeepsTasksOutOfTheDocument() {
        assertThat(svc.list(owner)).hasSize(2);
        assertThat(store.docs.get("zenith").json()).doesNotContain("tasks").contains("# Zenith");
        assertThat(store.tasks("zenith")).extracting(ProjectStore.Task::id).containsExactly("t1", "t2");
        assertThatThrownBy(() -> svc.importAll(owner, List.of(Map.of("id", "x", "name", "X")))).isInstanceOf(ProjectService.Conflict.class);
    }

    @Test
    void publicListHasOnlyPublicProjectsAndNoTasks() {
        var pub = svc.publicList();
        assertThat(pub).hasSize(1);
        assertThat(pub.getFirst().get("id")).isEqualTo("zenith");
        assertThat((List<?>) pub.getFirst().get("tasks")).isEmpty();
        assertThat(pub.getFirst()).doesNotContainKey("docs").doesNotContainKey("pages");
        assertThat(svc.view(owner, "zenith")).containsKey("pages");
    }

    @Test
    void collaboratorSeesOnlyTheirProjectAndEveryViewIsLogged() {
        var v = svc.view(collab, "zenith");
        assertThat((List<?>) v.get("members")).hasSize(2);
        assertThat(audit.rows).anyMatch(e -> e.action().equals("project.view") && "Minh".equals(e.name()));
        assertThatThrownBy(() -> svc.view(collab, "phonenest")).isInstanceOf(ProjectService.Denied.class);
        assertThatThrownBy(() -> svc.list(collab)).isInstanceOf(ProjectService.Denied.class);
        assertThat(audit.rows).filteredOn(e -> e.action().equals("access.denied")).hasSize(2);
    }

    @Test
    void collaboratorCannotEditProjectOrCreateOrDeleteTasks() {
        assertThatThrownBy(() -> svc.save(collab, "zenith", Map.of("name", "Hacked"))).isInstanceOf(ProjectService.Denied.class);
        assertThatThrownBy(() -> svc.delete(collab, "zenith")).isInstanceOf(ProjectService.Denied.class);
        assertThatThrownBy(() -> svc.addTask(collab, "zenith", "x")).isInstanceOf(ProjectService.Denied.class);
        assertThatThrownBy(() -> svc.deleteTask(collab, "zenith", "t1")).isInstanceOf(ProjectService.Denied.class);
        assertThatThrownBy(() -> svc.updateTask(collab, "zenith", "t1", Map.of("title", "x"))).isInstanceOf(ProjectService.Denied.class);
        assertThat(store.docs.get("zenith").json()).contains("\"Zenith\"");
    }

    @Test
    void collaboratorTakesATaskThenChangesOnlyItsStatus() {
        assertThatThrownBy(() -> svc.updateTask(collab, "zenith", "t1", Map.of("status", "done"))).isInstanceOf(ProjectService.Denied.class);
        var t = svc.updateTask(collab, "zenith", "t1", Map.of("assignee", "me"));
        assertThat(t.get("assignee")).isEqualTo("collab:7");
        assertThat(t.get("assigneeName")).isEqualTo("Minh (Thầy hướng dẫn)");
        assertThat(svc.updateTask(collab, "zenith", "t1", Map.of("status", "done")).get("status")).isEqualTo("done");
        // the owner assigns t2 to themself: the collaborator cannot take or move it
        svc.updateTask(owner, "zenith", "t2", Map.of("assignee", "owner"));
        assertThatThrownBy(() -> svc.updateTask(collab, "zenith", "t2", Map.of("assignee", "me"))).isInstanceOf(ProjectService.Denied.class);
        assertThatThrownBy(() -> svc.updateTask(collab, "zenith", "t2", Map.of("assignee", "collab:9"))).isInstanceOf(ProjectService.Denied.class);
        var release = new java.util.HashMap<String, Object>();
        release.put("assignee", null);
        assertThatThrownBy(() -> svc.updateTask(collab, "zenith", "t2", release)).isInstanceOf(ProjectService.Denied.class);
        assertThat(svc.updateTask(collab, "zenith", "t1", release).get("assignee")).isNull();
        assertThat(audit.rows).extracting(Audit.Entry::action).contains("task.take", "task.status", "task.release");
    }

    @Test
    void ownerCanAssignOnlyMembers() {
        assertThat(svc.updateTask(owner, "zenith", "t1", Map.of("assignee", "collab:7")).get("assigneeName")).isEqualTo("Thầy hướng dẫn");
        assertThatThrownBy(() -> svc.updateTask(owner, "zenith", "t1", Map.of("assignee", "collab:99"))).isInstanceOf(ProjectService.Invalid.class);
    }

    @Test
    void commentsAreOwnedByTheirAuthor() {
        var mine = svc.comment(collab, "zenith", "t1", "Em đã xem tài liệu");
        var theirs = svc.comment(owner, "zenith", null, "Ok");
        assertThatThrownBy(() -> svc.deleteComment(collab, "zenith", (long) theirs.get("id"))).isInstanceOf(ProjectService.Denied.class);
        svc.deleteComment(collab, "zenith", (long) mine.get("id"));
        svc.deleteComment(owner, "zenith", (long) theirs.get("id"));
        assertThatThrownBy(() -> svc.comment(collab, "zenith", null, " ")).isInstanceOf(ProjectService.Invalid.class);
        assertThatThrownBy(() -> svc.comment(other, "zenith", null, "hi")).isInstanceOf(ProjectService.Denied.class);
    }

    @Test
    void filesAreSizeLimitedHashedAndLogged() throws Exception {
        var f = svc.upload(collab, "zenith", "../../etc/báo cáo.pdf", "application/pdf", new ByteArrayInputStream("hello".getBytes(StandardCharsets.UTF_8)));
        assertThat(f.get("name")).isEqualTo("báo cáo.pdf");
        assertThat((String) f.get("sha256")).startsWith("2cf24dba5fb0");
        long id = (long) f.get("id");
        assertThat(Files.readString(svc.download(owner, "zenith", id).path())).isEqualTo("hello");
        assertThatThrownBy(() -> svc.upload(collab, "zenith", "big.bin", null, new ByteArrayInputStream(new byte[1001]))).isInstanceOf(ProjectService.Invalid.class).hasMessage("too_large");
        try (var s = Files.list(dir)) { assertThat(s.filter(p -> p.getFileName().toString().endsWith(".part"))).isEmpty(); }
        var ownerFile = svc.upload(owner, "zenith", "spec.md", "text/markdown", new ByteArrayInputStream(new byte[900]));
        // project quota (1500 bytes) leaves 595 bytes
        assertThatThrownBy(() -> svc.upload(collab, "zenith", "x.bin", null, new ByteArrayInputStream(new byte[600]))).hasMessage("too_large");
        assertThatThrownBy(() -> svc.deleteFile(collab, "zenith", (long) ownerFile.get("id"))).isInstanceOf(ProjectService.Denied.class);
        svc.deleteFile(collab, "zenith", id);
        assertThat(audit.rows).extracting(Audit.Entry::action).contains("file.upload", "file.delete");
        assertThat(audit.rows).filteredOn(e -> e.action().equals("file.download")).isEmpty(); // the owner's download is not a collaborator action
    }

    @Test
    void toolUseIsLoggedAndUnknownToolsRefused() {
        svc.toolUsed(collab, "data-analyze", "điểm.csv · 120 dòng");
        assertThat(audit.rows.getLast().action()).isEqualTo("tool.use");
        assertThatThrownBy(() -> svc.toolUsed(collab, "shell", "rm -rf")).isInstanceOf(ProjectService.Denied.class);
    }

    @Test
    void fileNamesNeverBecomePaths() {
        assertThat(ProjectService.fileName("..\\..\\a<b>.txt")).isEqualTo("ab.txt");
        assertThat(ProjectService.fileName("...")).isEqualTo("file");
        assertThat(ProjectService.mime("text/html; charset=x", "a")).isEqualTo("application/octet-stream");
    }
}
