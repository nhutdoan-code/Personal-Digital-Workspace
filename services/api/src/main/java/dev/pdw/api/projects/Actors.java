package dev.pdw.api.projects;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.stereotype.Component;

import dev.pdw.api.access.AccessService;
import dev.pdw.api.auth.AuthFilter;
import dev.pdw.api.auth.Sessions;

/** Turns the request's session into an Actor; a collaborator whose invite was revoked or ran out is locked. */
@Component
public class Actors {

    public static class Locked extends RuntimeException {}

    private final AccessService access;

    public Actors(AccessService access) {
        this.access = access;
    }

    public Actor of(HttpServletRequest req) {
        var s = (Sessions.Session) req.getAttribute(AuthFilter.SESSION);
        if (s == null) throw new Locked();
        if (s.owner()) return Actor.OWNER;
        var inv = access.inviteFor(s).orElseThrow(Locked::new);
        return new Actor(s.actor(), s.name() == null ? inv.displayName() : s.name(), inv.projects().getFirst().id(), inv.label());
    }
}
