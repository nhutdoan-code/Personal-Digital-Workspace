package dev.pdw.api.auth;

import java.time.Clock;
import java.time.Duration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import dev.pdw.api.access.AccessService;
import dev.pdw.api.access.Audit;
import dev.pdw.api.access.Invites;

@Configuration
class AuthConfig {

    @Bean
    Sessions sessions(@Value("${pdw.auth.idle-timeout:PT30M}") Duration idle, @Value("${pdw.auth.max-session:PT12H}") Duration absolute) {
        return new Sessions(Clock.systemUTC(), idle, absolute);
    }

    @Bean
    Throttle throttle() {
        return new Throttle(Clock.systemUTC());
    }

    @Bean
    AuthService authService(OwnerSecrets secrets, Sessions sessions, Throttle throttle, Audit audit) {
        return new AuthService(secrets, sessions, throttle, audit);
    }

    /** Guests get their own throttle, so guessing guest keys can never lock the owner out. */
    @Bean
    AccessService accessService(Invites invites, Sessions sessions, Audit audit) {
        return new AccessService(invites, sessions, new Throttle(Clock.systemUTC()), audit, Clock.systemUTC());
    }

    @Bean
    FilterRegistrationBean<AuthFilter> authFilter(AuthService auth, Audit audit) {
        var reg = new FilterRegistrationBean<>(new AuthFilter(auth, audit));
        reg.addUrlPatterns("/api/*");
        reg.setOrder(1);
        return reg;
    }
}
