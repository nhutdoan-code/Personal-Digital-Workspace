package dev.pdw.api.projects;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.security.DigestOutputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;

/**
 * File bytes for project attachments, on disk under one directory (a Docker volume in production).
 * A file is named by its database id only, so a user-supplied name never becomes a path.
 */
public class Blobs {

    public record Staged(Path tmp, long size, String sha256) {}

    public static class TooLarge extends IOException {
        TooLarge() { super("too_large"); }
    }

    private final Path dir;

    public Blobs(Path dir) throws IOException {
        this.dir = Files.createDirectories(dir.toAbsolutePath().normalize());
    }

    /** Copies the upload to a temp file, hashing it and refusing anything over max bytes. */
    public Staged stage(InputStream in, long max) throws IOException {
        Path tmp = Files.createTempFile(dir, "up-", ".part");
        MessageDigest md;
        try { md = MessageDigest.getInstance("SHA-256"); } catch (NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
        long size = 0;
        try (OutputStream out = new DigestOutputStream(Files.newOutputStream(tmp), md)) {
            byte[] buf = new byte[64 * 1024];
            for (int n; (n = in.read(buf)) > 0; ) {
                size += n;
                if (size > max) throw new TooLarge();
                out.write(buf, 0, n);
            }
        } catch (IOException e) {
            Files.deleteIfExists(tmp);
            throw e;
        }
        return new Staged(tmp, size, HexFormat.of().formatHex(md.digest()));
    }

    public void commit(Staged s, long id) throws IOException {
        Files.move(s.tmp(), path(id), StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
    }

    public void discard(Staged s) {
        try { Files.deleteIfExists(s.tmp()); } catch (IOException ignored) { /* best effort */ }
    }

    public Path path(long id) {
        return dir.resolve("f" + id);
    }
}
