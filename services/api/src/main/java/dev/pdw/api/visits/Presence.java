package dev.pdw.api.visits;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory presence: a session counts as "viewing now" while its last heartbeat is younger than the
 * window. Also remembers which session ids were already counted in the total (for a day) so a reload
 * or a replayed "first" call does not add to it again. Both maps are bounded.
 */
public class Presence {

    static final int MAX = 20_000;

    private final Clock clock;
    private final Duration window;
    private final Map<String, Instant> seen = new ConcurrentHashMap<>();
    private final Map<String, Instant> counted = new ConcurrentHashMap<>();

    public Presence(Clock clock, Duration window) {
        this.clock = clock;
        this.window = window;
    }

    /** At most this many new sessions per client address per hour add to the total (stops a script inflating it). */
    static final int PER_HOUR = 30;
    private final Map<String, int[]> perClient = new ConcurrentHashMap<>();
    private volatile long hour = -1;

    /** Records a heartbeat. Returns true when this session id was not counted before (so the total should grow). */
    public boolean beat(String sid, boolean first) {
        return beat(sid, first, "");
    }

    public boolean beat(String sid, boolean first, String client) {
        Instant now = clock.instant();
        prune(now);
        if (seen.size() < MAX || seen.containsKey(sid)) seen.put(sid, now);
        if (!first || counted.size() >= MAX || counted.containsKey(sid)) return false;
        long h = now.getEpochSecond() / 3600;
        if (h != hour) { perClient.clear(); hour = h; }
        int[] n = perClient.computeIfAbsent(client, k -> new int[1]);
        synchronized (n) { if (n[0] >= PER_HOUR) return false; n[0]++; }
        return counted.putIfAbsent(sid, now) == null;
    }

    public void leave(String sid) {
        seen.remove(sid);
    }

    public int online() {
        prune(clock.instant());
        return seen.size();
    }

    private void prune(Instant now) {
        Instant cut = now.minus(window);
        seen.values().removeIf(t -> t.isBefore(cut));
        Instant day = now.minus(Duration.ofDays(1));
        counted.values().removeIf(t -> t.isBefore(day));
    }
}
