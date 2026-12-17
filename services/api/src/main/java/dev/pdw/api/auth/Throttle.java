package dev.pdw.api.auth;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

/**
 * Brute-force guard for the single owner account. Counted globally, not per IP: there is only one
 * account to attack, and behind nginx every request comes from the same address anyway.
 * The first FREE failures in a row are free; each one after that locks the field for 30 s, doubling
 * up to 15 min. A correct unlock resets the count.
 */
public class Throttle {

    public static final int FREE = 5;
    private static final Duration BASE = Duration.ofSeconds(30);
    private static final Duration MAX = Duration.ofMinutes(15);

    private final Clock clock;
    private int failures;
    private Instant lockedUntil = Instant.EPOCH;

    public Throttle(Clock clock) {
        this.clock = clock;
    }

    /** Seconds the caller must still wait, 0 if an attempt is allowed now. */
    public synchronized long waitSeconds() {
        long ms = Duration.between(clock.instant(), lockedUntil).toMillis();
        return ms <= 0 ? 0 : (ms + 999) / 1000;
    }

    public synchronized void failure() {
        failures++;
        if (failures >= FREE) {
            long factor = 1L << Math.min(10, failures - FREE);
            Duration d = BASE.multipliedBy(factor);
            if (d.compareTo(MAX) > 0) d = MAX;
            lockedUntil = clock.instant().plus(d);
        }
    }

    public synchronized void success() {
        failures = 0;
        lockedUntil = Instant.EPOCH;
    }

    /** Attempts left before the next lock-out. */
    public synchronized int remaining() {
        return Math.max(0, FREE - failures);
    }
}
