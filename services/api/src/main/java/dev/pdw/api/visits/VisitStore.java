package dev.pdw.api.visits;

/** Persistent all-time visit total. */
public interface VisitStore {
    long increment();
    long total();
}
