package dev.pdw.api.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;

import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;

/** Hashing and generation helpers. Argon2id with the OWASP minimum (19 MiB, 2 passes) so a small VPS copes. */
public final class Passwords {

    public static final int MIN_LENGTH = 10;
    public static final int RECOVERY_CODES = 10;
    // Crockford base32: no I, L, O, U, so codes survive being read aloud or handwritten.
    private static final char[] ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ".toCharArray();
    private static final SecureRandom RNG = new SecureRandom();
    private static final Argon2PasswordEncoder ARGON = new Argon2PasswordEncoder(16, 32, 1, 19 * 1024, 2);
    // Verified against when no password is stored, so a probe cannot tell "not set" from "wrong" by timing.
    private static final String DUMMY = ARGON.encode("pdw-dummy-password");

    private Passwords() {}

    public static String hash(String raw) {
        return ARGON.encode(raw);
    }

    public static boolean matches(String raw, String hash) {
        return ARGON.matches(raw, hash == null ? DUMMY : hash);
    }

    /** XXXXX-XXXXX-XXXXX, 75 bits of randomness. */
    public static String newRecoveryCode() {
        var sb = new StringBuilder(17);
        for (int i = 0; i < 15; i++) {
            if (i > 0 && i % 5 == 0) sb.append('-');
            sb.append(ALPHABET[RNG.nextInt(ALPHABET.length)]);
        }
        return sb.toString();
    }

    public static List<String> newRecoveryCodes() {
        var out = new ArrayList<String>(RECOVERY_CODES);
        for (int i = 0; i < RECOVERY_CODES; i++) out.add(newRecoveryCode());
        return out;
    }

    /** A strong random password for `reset-password`: 4 groups of 5 base32 characters. */
    public static String newPassword() {
        return newRecoveryCode() + "-" + newRecoveryCode().substring(0, 5);
    }

    /** Upper-case, strip spaces and dashes, map look-alikes (O→0, I/L→1). Null if it cannot be a code. */
    public static String normalizeCode(String input) {
        if (input == null) return null;
        var sb = new StringBuilder();
        for (char c : input.toUpperCase().toCharArray()) {
            if (c == '-' || c == ' ') continue;
            if (c == 'O') c = '0';
            if (c == 'I' || c == 'L') c = '1';
            if (new String(ALPHABET).indexOf(c) < 0) return null;
            sb.append(c);
        }
        return sb.length() == 15 ? sb.toString() : null;
    }

    public static String sha256(String s) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    public static boolean constantEquals(String a, String b) {
        return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }

    public static String newToken() {
        byte[] b = new byte[32];
        RNG.nextBytes(b);
        return java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(b);
    }
}
