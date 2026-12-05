package net.cleangas.app.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import net.cleangas.app.dto.AuthResponse;
import net.cleangas.app.dto.LoginRequest;
import net.cleangas.app.dto.RegisterRequest;
import net.cleangas.app.dto.UserResponse;
import net.cleangas.app.security.CookieBearerTokenResolver;
import net.cleangas.app.services.AuthService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final CookieCsrfTokenRepository csrfTokenRepository;
    private final boolean secureCookie;

    public AuthController(
            AuthService authService,
            CookieCsrfTokenRepository csrfTokenRepository,
            @Value("${cleangas.security.cookie-secure:}") String secureCookieSetting,
            Environment environment
    ) {
        this.authService = authService;
        this.csrfTokenRepository = csrfTokenRepository;
        this.secureCookie = secureCookieSetting.isBlank()
                ? !environment.acceptsProfiles(Profiles.of("dev"))
                : Boolean.parseBoolean(secureCookieSetting);
    }

    @GetMapping("/csrf")
    public CsrfTokenResponse csrf(HttpServletRequest request, HttpServletResponse response) {
        CsrfToken csrfToken = csrfTokenRepository.loadToken(request);
        if (csrfToken == null) {
            csrfToken = csrfTokenRepository.generateToken(request);
            csrfTokenRepository.saveToken(csrfToken, request, response);
        }
        return new CsrfTokenResponse(csrfToken.getHeaderName(), csrfToken.getToken());
    }

    @GetMapping("/me")
    public UserResponse currentUser(@AuthenticationPrincipal Jwt jwt) {
        return authService.getCurrentUser(Long.valueOf(jwt.getSubject()));
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @PostMapping("/login")
    public AuthResponse login(
            @Valid @RequestBody LoginRequest request,
            HttpServletResponse response
    ) {
        AuthService.AuthenticatedUser authenticated = authService.login(request);
        response.addHeader(
                HttpHeaders.SET_COOKIE,
                accessCookie(authenticated.token(), AuthService.TOKEN_LIFETIME).toString()
        );
        return new AuthResponse(authenticated.user());
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpServletResponse response) {
        response.addHeader(
                HttpHeaders.SET_COOKIE,
                accessCookie("", Duration.ZERO).toString()
        );
    }

    private ResponseCookie accessCookie(String value, Duration maxAge) {
        return ResponseCookie.from(CookieBearerTokenResolver.COOKIE_NAME, value)
                .httpOnly(true)
                .secure(secureCookie)
                .sameSite("Strict")
                .path("/")
                .maxAge(maxAge)
                .build();
    }

    public record CsrfTokenResponse(String headerName, String token) {}
}
