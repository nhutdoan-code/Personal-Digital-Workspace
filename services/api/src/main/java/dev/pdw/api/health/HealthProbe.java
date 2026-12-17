package dev.pdw.api.health;

/** One check against a backing service. Implementations must never throw. */
public interface HealthProbe {
    ServiceHealth check();
}
