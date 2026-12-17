package dev.pdw.api.projects;

/**
 * Who is asking. The owner reaches every project; a collaborator reaches only the one project of
 * their invite. id is the audit actor ("owner" or "collab:<invite id>"), name what they typed at the
 * entry, invite the name the owner gave the invite.
 */
public record Actor(String id, String name, String project, String invite) {

    public static final Actor OWNER = new Actor("owner", "NHUTDOAN", null, null);

    public boolean owner() {
        return project == null;
    }

    /** Shown next to comments, files and tasks: the typed name, plus the invite name when they differ. */
    public String display() {
        if (owner() || invite == null || invite.equalsIgnoreCase(name)) return name;
        return name + " (" + invite + ")";
    }
}
