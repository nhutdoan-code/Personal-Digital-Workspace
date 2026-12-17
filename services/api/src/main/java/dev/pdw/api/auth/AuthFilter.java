package dev.pdw.api.auth;

import java.io.IOException;
import java.util.Set;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.web.filter.OncePerRequestFilter;

import dev.pdw.api.access.Audit;

/**
 * Every /api route needs an unlocked session, except health, the unlock flow and the public footer
 * counter and the public project list. Owner sessions reach everything. Collaborator sessions
 * (v0.3.0) only reach /api/projects/** (where ProjectService holds them to their one project and
 * their permissions), /api/collab/** and their own ping/lock. Anything else is 403 and is audited.
 */
public class AuthFilter extends OncePerRequestFilter {

    public static final String SESSION = "pdw.session";

    static final Set<String> OPEN = Set.of("/api/health", "/api/auth/status", "/api/auth/unlock", "/api/auth/lock",
        "/api/public/visit", "/api/public/leave", "/api/public/projects", "/api/auth/collab");
    static final Set<String> GUEST_ALSO = Set.of("/api/auth/ping");

    private final AuthService auth;
    private final Audit audit;

    public AuthFilter(AuthService auth) {
        this(auth, Audit.NONE);
    }

    public AuthFilter(AuthService auth, Audit audit) {
        this.auth = auth;
        this.audit = audit;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain) throws ServletException, IOException {
        String path = req.getRequestURI().substring(req.getContextPath().length());
        if (OPEN.contains(path) || "OPTIONS".equals(req.getMethod())) {
            auth.peek(AuthController.token(req)).ifPresent(s -> req.setAttribute(SESSION, s));
            chain.doFilter(req, res);
            return;
        }
        var s = auth.session(AuthController.token(req));
        if (s.isEmpty()) {
            write(res, 401, "locked");
            return;
        }
        req.setAttribute(SESSION, s.get());
        if (s.get().owner() || path.startsWith("/api/projects/") || path.startsWith("/api/collab/") || GUEST_ALSO.contains(path)) {
            chain.doFilter(req, res);
            return;
        }
        audit.log(s.get().actor(), s.get().name(), null, "access.denied", req.getMethod() + " " + path, false);
        write(res, 403, "forbidden");
    }

    private static void write(HttpServletResponse res, int status, String error) throws IOException {
        res.setStatus(status);
        res.setContentType("application/json");
        res.getWriter().write("{\"error\":\"" + error + "\"}");
    }
}
