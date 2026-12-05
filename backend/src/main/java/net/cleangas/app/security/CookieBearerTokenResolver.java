package net.cleangas.app.security;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;
import org.springframework.stereotype.Component;

import java.util.Arrays;

@Component
public class CookieBearerTokenResolver implements BearerTokenResolver {

    public static final String COOKIE_NAME = "cleangas_access";

    @Override
    public String resolve(HttpServletRequest request) throws OAuth2AuthenticationException {
        String method = request.getMethod();
        String requestPath = request.getRequestURI().substring(request.getContextPath().length());
        String servletPath = request.getServletPath();
        boolean publicAuthPath = isPublicAuthPath(requestPath) || isPublicAuthPath(servletPath);
        boolean publicApiRead = "GET".equals(method)
                && (isPublicApiRead(requestPath) || isPublicApiRead(servletPath));
        boolean publicDocs = isPublicDocsPath(requestPath) || isPublicDocsPath(servletPath);
        if (publicAuthPath || publicApiRead || publicDocs || "OPTIONS".equals(method)) {
            return null;
        }

        Cookie[] cookies = request.getCookies();
        if (cookies == null) return null;

        return Arrays.stream(cookies)
                .filter(cookie -> COOKIE_NAME.equals(cookie.getName()))
                .map(Cookie::getValue)
                .findFirst()
                .orElse(null);
    }

    private boolean isPublicAuthPath(String path) {
        return path != null
                && (path.equals("/api/auth")
                || (path.startsWith("/api/auth/") && !path.equals("/api/auth/me")));
    }

    private boolean isPublicApiRead(String path) {
        return path != null
                && (path.startsWith("/api/stations/")
                || path.equals("/api/stations")
                || path.equals("/api/reservations/availability"));
    }

    private boolean isPublicDocsPath(String path) {
        return path != null
                && (path.equals("/swagger-ui.html")
                || path.startsWith("/swagger-ui/")
                || path.startsWith("/v3/api-docs"));
    }
}
