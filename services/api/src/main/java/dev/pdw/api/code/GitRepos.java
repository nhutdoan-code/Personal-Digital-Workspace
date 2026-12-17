package dev.pdw.api.code;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

import org.eclipse.jgit.api.Git;
import org.eclipse.jgit.api.errors.GitAPIException;
import org.eclipse.jgit.dircache.DirCache;
import org.eclipse.jgit.dircache.DirCacheBuilder;
import org.eclipse.jgit.dircache.DirCacheEntry;
import org.eclipse.jgit.lib.CommitBuilder;
import org.eclipse.jgit.lib.Constants;
import org.eclipse.jgit.lib.FileMode;
import org.eclipse.jgit.lib.ObjectId;
import org.eclipse.jgit.lib.ObjectInserter;
import org.eclipse.jgit.lib.ObjectReader;
import org.eclipse.jgit.lib.PersonIdent;
import org.eclipse.jgit.lib.Ref;
import org.eclipse.jgit.lib.RefUpdate;
import org.eclipse.jgit.lib.Repository;
import org.eclipse.jgit.merge.MergeStrategy;
import org.eclipse.jgit.merge.ResolveMerger;
import org.eclipse.jgit.revwalk.RevCommit;
import org.eclipse.jgit.revwalk.RevWalk;
import org.eclipse.jgit.revwalk.filter.RevFilter;
import org.eclipse.jgit.storage.file.FileRepositoryBuilder;
import org.eclipse.jgit.transport.CredentialsProvider;
import org.eclipse.jgit.transport.PushResult;
import org.eclipse.jgit.transport.RefSpec;
import org.eclipse.jgit.transport.RemoteRefUpdate;
import org.eclipse.jgit.transport.UsernamePasswordCredentialsProvider;
import org.eclipse.jgit.treewalk.TreeWalk;

/**
 * Git for Studio code (v0.4.0), in pure Java. Each project has one bare clone on disk; nothing is ever
 * checked out. Files are read straight from git objects, edits live in Postgres as drafts until a
 * commit writes them as new objects, and pushes go to the project's GitHub repo with the token from
 * the server's environment (never sent to a browser, never written to disk).
 */
public class GitRepos {

    public static class GitFailure extends RuntimeException { public GitFailure(String m, Throwable c) { super(m, c); } public GitFailure(String m) { super(m); } }

    public record FileEntry(String path, String blob, long size) {}
    public record Blob(byte[] bytes, boolean binary) {}
    public record CommitInfo(String sha, String title, String author, Instant at) {}
    public record BranchInfo(String name, String head, String title, Instant at, String remoteHead) {}
    public record MergeResult(boolean ok, String sha, List<String> conflicts) {}

    /** github.com repos only, so a token is never sent anywhere else. */
    private static final Pattern GITHUB = Pattern.compile("^https://github\\.com/[A-Za-z0-9-]{1,39}/[A-Za-z0-9._-]{1,100}?(\\.git)?/?$");
    public static final Pattern BRANCH = Pattern.compile("^(?!/)(?!.*\\.\\.)(?!.*//)[A-Za-z0-9._/-]{1,120}(?<![/.])$");
    private static final int MAX_FILES = 20_000;

    private final Path root;
    private final boolean allowLocal;
    private final long maxRepoBytes;

    public GitRepos(Path root, boolean allowLocal, long maxRepoBytes) throws IOException {
        this.root = Files.createDirectories(root);
        this.allowLocal = allowLocal;
        this.maxRepoBytes = maxRepoBytes;
    }

    /** A normalized clone URL, or null if it is not a repo we may talk to. */
    public String cleanUrl(String url) {
        if (url == null) return null;
        String u = url.strip();
        if (GITHUB.matcher(u).matches()) {
            u = u.replaceAll("/$", "");
            return u.endsWith(".git") ? u : u + ".git";
        }
        // tests and local setups only (pdw.code.allow-local): a path to a repo on the same machine
        if (allowLocal && (u.startsWith("/") || u.startsWith("file:"))) return u;
        return null;
    }

    private Path dir(String project) {
        return root.resolve(project + ".git");
    }

    public boolean exists(String project) {
        return Files.isDirectory(dir(project).resolve("objects"));
    }

    private Repository open(String project) {
        try {
            return new FileRepositoryBuilder().setGitDir(dir(project).toFile()).setBare().setMustExist(true).build();
        } catch (IOException e) {
            throw new GitFailure("not_connected", e);
        }
    }

    private static CredentialsProvider creds(String token) {
        return token == null || token.isBlank() ? null : new UsernamePasswordCredentialsProvider("x-access-token", token);
    }

    /** Clones (bare). Returns the default branch. A failed clone leaves nothing behind. */
    public String cloneRepo(String project, String url, String token) {
        Path d = dir(project);
        if (exists(project)) deleteDir(d);
        try (Git git = Git.cloneRepository().setURI(url).setDirectory(d.toFile()).setBare(true)
                .setCloneAllBranches(true).setCredentialsProvider(creds(token)).setTimeout(120).call()) {
            if (size(d) > maxRepoBytes) { deleteDir(d); throw new GitFailure("too_large"); }
            Repository r = git.getRepository();
            // keep what we fetched as remote-tracking refs too, so later fetches compare cleanly
            for (Ref ref : r.getRefDatabase().getRefsByPrefix(Constants.R_HEADS)) {
                RefUpdate u = r.updateRef(Constants.R_REMOTES + "origin/" + ref.getName().substring(Constants.R_HEADS.length()));
                u.setNewObjectId(ref.getObjectId());
                u.forceUpdate();
            }
            String head = r.getFullBranch();
            String def = head != null && head.startsWith(Constants.R_HEADS) ? head.substring(Constants.R_HEADS.length()) : null;
            if (def == null || r.exactRef(Constants.R_HEADS + def) == null) throw new GitFailure("empty_repo");
            return def;
        } catch (GitAPIException | IOException e) {
            deleteDir(d);
            throw new GitFailure(reason(e), e);
        } catch (GitFailure e) {
            deleteDir(d);
            throw e;
        }
    }

    /** Fetches every branch. Local branches that are behind move forward; diverged ones are reported. */
    public List<String> fetch(String project, String url, String token) {
        var diverged = new ArrayList<String>();
        try (Repository r = open(project); Git git = new Git(r); RevWalk rw = new RevWalk(r)) {
            git.fetch().setRemote(url).setRefSpecs(new RefSpec("+refs/heads/*:refs/remotes/origin/*"))
                .setCredentialsProvider(creds(token)).setTimeout(120).setRemoveDeletedRefs(true).call();
            for (Ref rem : r.getRefDatabase().getRefsByPrefix(Constants.R_REMOTES + "origin/")) {
                String name = rem.getName().substring((Constants.R_REMOTES + "origin/").length());
                Ref local = r.exactRef(Constants.R_HEADS + name);
                if (local == null) { set(r, name, rem.getObjectId(), null); continue; }
                if (local.getObjectId().equals(rem.getObjectId())) continue;
                RevCommit l = rw.parseCommit(local.getObjectId()), m = rw.parseCommit(rem.getObjectId());
                if (rw.isMergedInto(l, m)) set(r, name, m, l);
                else if (!rw.isMergedInto(m, l)) diverged.add(name);
                rw.reset();
            }
            return diverged;
        } catch (GitAPIException | IOException e) {
            throw new GitFailure(reason(e), e);
        }
    }

    public List<BranchInfo> branches(String project) {
        try (Repository r = open(project); RevWalk rw = new RevWalk(r)) {
            var out = new ArrayList<BranchInfo>();
            for (Ref ref : r.getRefDatabase().getRefsByPrefix(Constants.R_HEADS)) {
                RevCommit c = rw.parseCommit(ref.getObjectId());
                String name = ref.getName().substring(Constants.R_HEADS.length());
                Ref rem = r.exactRef(Constants.R_REMOTES + "origin/" + name);
                out.add(new BranchInfo(name, c.name(), c.getShortMessage(), Instant.ofEpochSecond(c.getCommitTime()), rem == null ? null : rem.getObjectId().name()));
            }
            out.sort(Comparator.comparing(BranchInfo::at).reversed());
            return out;
        } catch (IOException e) {
            throw new GitFailure("read_failed", e);
        }
    }

    public Optional<String> head(String project, String branch) {
        try (Repository r = open(project)) {
            Ref ref = r.exactRef(Constants.R_HEADS + branch);
            return Optional.ofNullable(ref).map(x -> x.getObjectId().name());
        } catch (IOException e) {
            throw new GitFailure("read_failed", e);
        }
    }

    public void createBranch(String project, String name, String from) {
        try (Repository r = open(project)) {
            if (r.exactRef(Constants.R_HEADS + name) != null) return;
            Ref src = r.exactRef(Constants.R_HEADS + from);
            if (src == null) throw new GitFailure("no_branch");
            set(r, name, src.getObjectId(), null);
        } catch (IOException e) {
            throw new GitFailure("write_failed", e);
        }
    }

    public List<FileEntry> files(String project, String branch) {
        try (Repository r = open(project); RevWalk rw = new RevWalk(r); TreeWalk tw = new TreeWalk(r)) {
            Ref ref = r.exactRef(Constants.R_HEADS + branch);
            if (ref == null) throw new GitFailure("no_branch");
            tw.addTree(rw.parseCommit(ref.getObjectId()).getTree());
            tw.setRecursive(true);
            var out = new ArrayList<FileEntry>();
            try (ObjectReader or = r.newObjectReader()) {
                while (tw.next() && out.size() < MAX_FILES) {
                    if (tw.getFileMode(0) == FileMode.GITLINK) continue;
                    ObjectId id = tw.getObjectId(0);
                    out.add(new FileEntry(tw.getPathString(), id.name(), or.getObjectSize(id, Constants.OBJ_BLOB)));
                }
            }
            return out;
        } catch (IOException e) {
            throw new GitFailure("read_failed", e);
        }
    }

    /** The file at the branch head, or empty if it does not exist there. */
    public Optional<Blob> read(String project, String branch, String path, long max) {
        try (Repository r = open(project); RevWalk rw = new RevWalk(r)) {
            Ref ref = r.exactRef(Constants.R_HEADS + branch);
            if (ref == null) throw new GitFailure("no_branch");
            try (TreeWalk tw = TreeWalk.forPath(r, path, rw.parseCommit(ref.getObjectId()).getTree())) {
                if (tw == null || tw.isSubtree()) return Optional.empty();
                var loader = r.open(tw.getObjectId(0), Constants.OBJ_BLOB);
                if (loader.getSize() > max) return Optional.of(new Blob(new byte[0], true));
                byte[] b = loader.getBytes();
                return Optional.of(new Blob(b, isBinary(b)));
            }
        } catch (IOException e) {
            throw new GitFailure("read_failed", e);
        }
    }

    public Optional<String> blobId(String project, String branch, String path) {
        try (Repository r = open(project); RevWalk rw = new RevWalk(r)) {
            Ref ref = r.exactRef(Constants.R_HEADS + branch);
            if (ref == null) return Optional.empty();
            try (TreeWalk tw = TreeWalk.forPath(r, path, rw.parseCommit(ref.getObjectId()).getTree())) {
                return tw == null ? Optional.empty() : Optional.of(tw.getObjectId(0).name());
            }
        } catch (IOException e) {
            throw new GitFailure("read_failed", e);
        }
    }

    public static boolean isBinary(byte[] b) {
        int n = Math.min(b.length, 8000);
        for (int i = 0; i < n; i++) if (b[i] == 0) return true;
        return false;
    }

    /**
     * Writes one commit on top of the branch head: changes maps a path to its new text, or to null to
     * delete it. The branch only moves if nobody else moved it meanwhile.
     */
    public String commit(String project, String branch, Map<String, String> changes, String message, PersonIdent author, PersonIdent committer) {
        try (Repository r = open(project); RevWalk rw = new RevWalk(r); ObjectInserter ins = r.newObjectInserter()) {
            Ref ref = r.exactRef(Constants.R_HEADS + branch);
            if (ref == null) throw new GitFailure("no_branch");
            RevCommit parent = rw.parseCommit(ref.getObjectId());
            DirCache dc = DirCache.newInCore();
            DirCacheBuilder b = dc.builder();
            try (TreeWalk tw = new TreeWalk(r)) {
                tw.addTree(parent.getTree());
                tw.setRecursive(true);
                while (tw.next()) {
                    if (changes.containsKey(tw.getPathString())) continue;
                    DirCacheEntry e = new DirCacheEntry(tw.getPathString());
                    e.setFileMode(tw.getFileMode(0));
                    e.setObjectId(tw.getObjectId(0));
                    b.add(e);
                }
            }
            for (var c : changes.entrySet()) {
                if (c.getValue() == null) continue;
                DirCacheEntry e = new DirCacheEntry(c.getKey());
                e.setFileMode(FileMode.REGULAR_FILE);
                e.setObjectId(ins.insert(Constants.OBJ_BLOB, c.getValue().getBytes(StandardCharsets.UTF_8)));
                b.add(e);
            }
            b.finish();
            ObjectId tree = dc.writeTree(ins);
            if (tree.equals(parent.getTree().getId())) throw new GitFailure("nothing_to_commit");
            CommitBuilder cb = new CommitBuilder();
            cb.setTreeId(tree);
            cb.setParentId(parent);
            cb.setAuthor(author);
            cb.setCommitter(committer);
            cb.setMessage(message);
            ObjectId id = ins.insert(cb);
            ins.flush();
            set(r, branch, id, parent);
            return id.name();
        } catch (IOException e) {
            throw new GitFailure("write_failed", e);
        }
    }

    /** Merges a branch into the target in memory; on conflicts nothing changes and the paths are returned. */
    public MergeResult merge(String project, String branch, String into, PersonIdent committer) {
        try (Repository r = open(project); RevWalk rw = new RevWalk(r); ObjectInserter ins = r.newObjectInserter()) {
            Ref src = r.exactRef(Constants.R_HEADS + branch), dst = r.exactRef(Constants.R_HEADS + into);
            if (src == null || dst == null) throw new GitFailure("no_branch");
            RevCommit s = rw.parseCommit(src.getObjectId()), d = rw.parseCommit(dst.getObjectId());
            if (rw.isMergedInto(s, d)) return new MergeResult(true, d.name(), List.of());
            rw.reset();
            if (rw.isMergedInto(d, s)) { set(r, into, s, d); return new MergeResult(true, s.name(), List.of()); }
            ResolveMerger m = (ResolveMerger) MergeStrategy.RECURSIVE.newMerger(r, true);
            if (!m.merge(d, s)) return new MergeResult(false, null, new ArrayList<>(m.getMergeResults().keySet()));
            CommitBuilder cb = new CommitBuilder();
            cb.setTreeId(m.getResultTreeId());
            cb.setParentIds(d, s);
            cb.setAuthor(committer);
            cb.setCommitter(committer);
            cb.setMessage("Merge branch '" + branch + "' into " + into);
            ObjectId id = ins.insert(cb);
            ins.flush();
            set(r, into, id, d);
            return new MergeResult(true, id.name(), List.of());
        } catch (IOException e) {
            throw new GitFailure("write_failed", e);
        }
    }

    /** Pushes one branch. Returns null when it went through, else a short reason. */
    public String push(String project, String url, String token, String branch) {
        if (token == null || token.isBlank()) { if (!allowLocal || !(url.startsWith("/") || url.startsWith("file:"))) return "no_token"; }
        try (Repository r = open(project); Git git = new Git(r)) {
            Iterable<PushResult> res = git.push().setRemote(url).setRefSpecs(new RefSpec(Constants.R_HEADS + branch + ":" + Constants.R_HEADS + branch))
                .setCredentialsProvider(creds(token)).setTimeout(120).call();
            for (PushResult pr : res) for (RemoteRefUpdate u : pr.getRemoteUpdates()) {
                if (u.getStatus() != RemoteRefUpdate.Status.OK && u.getStatus() != RemoteRefUpdate.Status.UP_TO_DATE) return u.getStatus().name().toLowerCase();
            }
            Ref local = r.exactRef(Constants.R_HEADS + branch);
            if (local != null) {
                RefUpdate u = r.updateRef(Constants.R_REMOTES + "origin/" + branch);
                u.setNewObjectId(local.getObjectId());
                u.forceUpdate();
            }
            return null;
        } catch (GitAPIException | IOException e) {
            return reason(e);
        }
    }

    public List<CommitInfo> log(String project, String branch, int max) {
        try (Repository r = open(project); Git git = new Git(r)) {
            Ref ref = r.exactRef(Constants.R_HEADS + branch);
            if (ref == null) throw new GitFailure("no_branch");
            var out = new ArrayList<CommitInfo>();
            for (RevCommit c : git.log().add(ref.getObjectId()).setMaxCount(max).setRevFilter(RevFilter.ALL).call()) {
                out.add(new CommitInfo(c.name(), c.getShortMessage(), c.getAuthorIdent().getName(), Instant.ofEpochSecond(c.getCommitTime())));
            }
            return out;
        } catch (GitAPIException | IOException e) {
            throw new GitFailure("read_failed", e);
        }
    }

    /** Zips the branch with the drafts applied (null = deleted). */
    public void zip(String project, String branch, Map<String, String> drafts, String folder, OutputStream out) throws IOException {
        try (Repository r = open(project); RevWalk rw = new RevWalk(r); TreeWalk tw = new TreeWalk(r); ZipOutputStream z = new ZipOutputStream(out)) {
            Ref ref = r.exactRef(Constants.R_HEADS + branch);
            if (ref == null) throw new GitFailure("no_branch");
            tw.addTree(rw.parseCommit(ref.getObjectId()).getTree());
            tw.setRecursive(true);
            while (tw.next()) {
                String p = tw.getPathString();
                if (drafts.containsKey(p) || tw.getFileMode(0) == FileMode.GITLINK) continue;
                z.putNextEntry(new ZipEntry(folder + "/" + p));
                r.open(tw.getObjectId(0)).copyTo(z);
                z.closeEntry();
            }
            for (var d : drafts.entrySet()) {
                if (d.getValue() == null) continue;
                z.putNextEntry(new ZipEntry(folder + "/" + d.getKey()));
                z.write(d.getValue().getBytes(StandardCharsets.UTF_8));
                z.closeEntry();
            }
        }
    }

    public void remove(String project) {
        deleteDir(dir(project));
    }

    /* ---------- helpers ---------- */

    private static void set(Repository r, String branch, ObjectId to, ObjectId expected) throws IOException {
        RefUpdate u = r.updateRef(Constants.R_HEADS + branch);
        u.setNewObjectId(to);
        if (expected != null) u.setExpectedOldObjectId(expected);
        else u.setExpectedOldObjectId(ObjectId.zeroId());
        RefUpdate.Result res = u.update();
        if (res != RefUpdate.Result.NEW && res != RefUpdate.Result.FAST_FORWARD && res != RefUpdate.Result.FORCED && res != RefUpdate.Result.NO_CHANGE)
            throw new GitFailure("branch_moved");
    }

    private static String reason(Exception e) {
        String m = String.valueOf(e.getMessage()).toLowerCase();
        if (m.contains("not authorized") || m.contains("authentication") || m.contains("401") || m.contains("403")) return "auth_failed";
        if (m.contains("not found") || m.contains("404") || m.contains("repository not found")) return "repo_not_found";
        if (m.contains("unknownhost") || m.contains("timed out") || m.contains("connect")) return "network";
        return "git_error";
    }

    private static long size(Path d) {
        try (Stream<Path> s = Files.walk(d)) {
            return s.filter(Files::isRegularFile).mapToLong(p -> p.toFile().length()).sum();
        } catch (IOException e) {
            return 0;
        }
    }

    private static void deleteDir(Path d) {
        if (!Files.exists(d)) return;
        try (Stream<Path> s = Files.walk(d)) {
            s.sorted(Comparator.reverseOrder()).forEach(p -> p.toFile().delete());
        } catch (IOException ignored) {
            // best effort
        }
    }

    static Map<String, Object> branchView(BranchInfo b) {
        var m = new LinkedHashMap<String, Object>();
        m.put("name", b.name());
        m.put("head", b.head());
        m.put("title", b.title());
        m.put("at", b.at());
        m.put("pushed", b.head().equals(b.remoteHead()));
        return m;
    }

}
