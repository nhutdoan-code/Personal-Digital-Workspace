package dev.pdw.api.visits;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;

class VisitsControllerTest {

    static class MemStore implements VisitStore {
        long n;
        public long increment() { return ++n; }
        public long total() { return n; }
    }

    static class MutableClock extends Clock {
        Instant now = Instant.parse("2026-12-15T00:00:00Z");
        public ZoneOffset getZone() { return ZoneOffset.UTC; }
        public Clock withZone(java.time.ZoneId z) { return this; }
        public Instant instant() { return now; }
    }

    final MemStore store = new MemStore();
    final MutableClock clock = new MutableClock();
    final VisitsController c = new VisitsController(store, new Presence(clock, Duration.ofSeconds(45)));

    VisitsController.Stats beat(String sid, boolean first) {
        return (VisitsController.Stats) c.visit(new VisitsController.Beat(sid, first), null).getBody();
    }

    @Test
    void firstBeatCountsOnceAndHeartbeatsDoNot() {
        assertThat(beat("aaaaaaaa-1", true)).isEqualTo(new VisitsController.Stats(1, 1));
        assertThat(beat("aaaaaaaa-1", true).total()).isEqualTo(1);   // replayed "first"
        assertThat(beat("aaaaaaaa-1", false).total()).isEqualTo(1);
        assertThat(beat("bbbbbbbb-2", true)).isEqualTo(new VisitsController.Stats(2, 2));
    }

    @Test
    void onlineDropsAfterWindowOrLeave() {
        beat("aaaaaaaa-1", true);
        beat("bbbbbbbb-2", true);
        c.leave(new VisitsController.Leave("aaaaaaaa-1"));
        assertThat(beat("bbbbbbbb-2", false).online()).isEqualTo(1);
        clock.now = clock.now.plusSeconds(60);
        assertThat(beat("cccccccc-3", true).online()).isEqualTo(1);
    }

    @Test
    void oneClientCannotInflateTheTotal() {
        for (int i = 0; i < 50; i++) beat("ssssssss-" + i, true);
        assertThat(store.n).isEqualTo(Presence.PER_HOUR);
        clock.now = clock.now.plusSeconds(3600);
        beat("tttttttt-1", true);
        assertThat(store.n).isEqualTo(Presence.PER_HOUR + 1);
    }

    @Test
    void badSessionIdIsRejected() {
        assertThat(c.visit(new VisitsController.Beat("<script>", true), null).getStatusCode().value()).isEqualTo(400);
        assertThat(c.visit(new VisitsController.Beat(null, true), null).getStatusCode().value()).isEqualTo(400);
        assertThat(store.n).isZero();
    }
}
