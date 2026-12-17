package dev.pdw.api.access;

import java.time.Instant;
import java.util.List;

/**
 * Append-only record of sign-ins, invites, refused requests (v0.2.0) and, since v0.3.0, everything a
 * collaborator does: viewing the project, comments, tasks, files and tools. actor is "owner",
 * "collab:<invite id>" or "anonymous"; name is the display name a collaborator typed at the entry.
 */
public interface Audit {

    record Entry(long id, Instant at, String actor, String name, String project, String action, String target, boolean ok) {}

    /** Filter for the owner's review page. Null fields match everything; before pages by id. */
    record Query(String actor, String project, Boolean ok, Long before, int limit) {
        public static Query latest(int limit) { return new Query(null, null, null, null, limit); }
    }

    void log(String actor, String name, String project, String action, String target, boolean ok);

    default void record(String actor, String action, String target, boolean ok) {
        log(actor, null, null, action, target, ok);
    }

    List<Entry> find(Query q);

    default List<Entry> latest(int limit) {
        return find(Query.latest(limit));
    }

    Audit NONE = new Audit() {
        public void log(String actor, String name, String project, String action, String target, boolean ok) {}
        public List<Entry> find(Query q) { return List.of(); }
    };
}
