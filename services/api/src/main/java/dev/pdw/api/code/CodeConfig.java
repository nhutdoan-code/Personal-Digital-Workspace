package dev.pdw.api.code;

import java.io.IOException;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.time.Clock;
import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.util.unit.DataSize;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;
import org.springframework.web.socket.server.HandshakeInterceptor;
import org.springframework.web.socket.server.standard.ServletServerContainerFactoryBean;

import dev.pdw.api.access.Audit;
import dev.pdw.api.access.Invites;
import dev.pdw.api.projects.Actors;
import dev.pdw.api.projects.ProjectService;

@Configuration
@EnableWebSocket
class CodeConfig implements WebSocketConfigurer {

    private final CodeLive live = new CodeLive();
    private CodeService service;
    private Actors actors;
    private final String[] origins;

    CodeConfig(@Value("${pdw.code.allowed-origins:}") String origins) {
        this.origins = Arrays.stream(origins.split(",")).map(String::strip).filter(s -> !s.isEmpty()).toArray(String[]::new);
    }

    @Bean
    GitRepos gitRepos(@Value("${pdw.code.dir:./data/repos}") String dir, @Value("${pdw.code.allow-local:false}") boolean allowLocal,
                      @Value("${pdw.code.max-repo:300MB}") DataSize maxRepo) throws IOException {
        return new GitRepos(Path.of(dir), allowLocal, maxRepo.toBytes());
    }

    @Bean
    CodeService codeService(CodeStore store, GitRepos git, ProjectService projects, Invites invites, Audit audit, Actors actors,
                            @Value("${pdw.code.git-name:NHUTDOAN}") String name, @Value("${pdw.code.git-email:}") String email,
                            @Value("${pdw.code.max-file:1MB}") DataSize maxFile) {
        this.service = new CodeService(store, git, projects, invites, audit, System::getenv,
            new CodeService.Identity(name, email == null || email.isBlank() ? null : email.strip()),
            new CodeService.Limits(maxFile.toBytes(), 2000), Clock.systemUTC());
        this.actors = actors;
        return service;
    }

    @Bean
    CodeLive codeLive() {
        return live;
    }

    @Bean
    ServletServerContainerFactoryBean webSocketContainer() {
        var f = new ServletServerContainerFactoryBean();
        f.setMaxBinaryMessageBufferSize(4 * 1024 * 1024);
        f.setMaxTextMessageBufferSize(64 * 1024);
        f.setMaxSessionIdleTimeout(30L * 60 * 1000);
        return f;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        var reg = registry.addHandler(live, "/api/projects/*/code/live").addInterceptors(new Gate());
        // same origin only, unless dev origins are listed (Vite on another port)
        if (origins.length > 0) reg.setAllowedOriginPatterns(origins);
    }

    /** The handshake goes through AuthFilter like any /api/projects route; here: which project, file, and rights. */
    private final class Gate implements HandshakeInterceptor {
        @Override
        public boolean beforeHandshake(ServerHttpRequest request, ServerHttpResponse response, WebSocketHandler h, Map<String, Object> attrs) {
            if (!(request instanceof ServletServerHttpRequest sr)) return false;
            HttpServletRequest req = sr.getServletRequest();
            String[] parts = req.getRequestURI().split("/");
            // /api/projects/{id}/code/live
            if (parts.length < 6) return false;
            String project = URLDecoder.decode(parts[3], StandardCharsets.UTF_8);
            var q = query(req.getQueryString());
            try {
                var a = actors.of(req);
                String branch = q.get("branch");
                String path = CodeService.cleanPath(q.get("path"));
                boolean write = service.canWrite(a, project, branch);
                attrs.put("room", project + "|" + branch + "|" + path);
                attrs.put("write", write);
                attrs.put("actor", a.id());
                return true;
            } catch (RuntimeException e) {
                response.setStatusCode(org.springframework.http.HttpStatus.FORBIDDEN);
                return false;
            }
        }

        @Override
        public void afterHandshake(ServerHttpRequest request, ServerHttpResponse response, WebSocketHandler h, Exception e) {}
    }

    private static Map<String, String> query(String q) {
        var m = new HashMap<String, String>();
        if (q == null) return m;
        for (String kv : q.split("&")) {
            int i = kv.indexOf('=');
            if (i > 0) m.put(URLDecoder.decode(kv.substring(0, i), StandardCharsets.UTF_8), URLDecoder.decode(kv.substring(i + 1), StandardCharsets.UTF_8));
        }
        return m;
    }
}
