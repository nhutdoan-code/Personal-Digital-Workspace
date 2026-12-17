package dev.pdw.api.health;

/** Status of one backing service. {@code detail} is a short, non-sensitive description. */
public record ServiceHealth(String name, Status status, String detail) {
    public enum Status { UP, DOWN }

    public static ServiceHealth up(String name, String detail) { return new ServiceHealth(name, Status.UP, detail); }
    public static ServiceHealth down(String name, String detail) { return new ServiceHealth(name, Status.DOWN, detail); }
}
