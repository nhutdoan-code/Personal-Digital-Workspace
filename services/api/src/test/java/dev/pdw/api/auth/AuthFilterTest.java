package dev.pdw.api.auth;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;

import jakarta.servlet.http.Cookie;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class AuthFilterTest {

    final AuthService auth = new AuthService(new AuthServiceTest.MemorySecrets(), new Sessions(Clock.systemUTC(), Duration.ofMinutes(30), Duration.ofHours(12)), new Throttle(Clock.systemUTC()));
    final AuthFilter filter = new AuthFilter(auth);

    MockHttpServletResponse call(String path, Cookie cookie) throws Exception {
        var req = new MockHttpServletRequest("GET", path);
        if (cookie != null) req.setCookies(cookie);
        var res = new MockHttpServletResponse();
        filter.doFilter(req, res, new MockFilterChain());
        return res;
    }

    @Test
    void openRoutesPassLockedRoutesGive401() throws Exception {
        assertThat(call("/api/health", null).getStatus()).isEqualTo(200);
        assertThat(call("/api/auth/status", null).getStatus()).isEqualTo(200);
        assertThat(call("/api/news", null).getStatus()).isEqualTo(401);
        assertThat(call("/api/public/visit", null).getStatus()).isEqualTo(200);
        assertThat(call("/api/public/other", null).getStatus()).isEqualTo(401);
        assertThat(call("/api/auth/password", null).getStatus()).isEqualTo(401);
    }

    @Test
    void unlockedSessionPasses() throws Exception {
        auth.setPassword("correct horse battery");
        String token = ((AuthService.UnlockResult.Ok) auth.unlock("correct horse battery")).token();
        assertThat(call("/api/news", new Cookie(AuthController.COOKIE, token)).getStatus()).isEqualTo(200);
        assertThat(call("/api/news", new Cookie(AuthController.COOKIE, "forged")).getStatus()).isEqualTo(401);
    }
}
