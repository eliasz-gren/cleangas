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
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.headers.Header;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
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
@Tag(name = "Authentication", description = "Register accounts and manage JWT cookie authentication")
public class AuthController {

    private final AuthService authService;
    private final CookieCsrfTokenRepository csrfTokenRepository;
    private final boolean secureCookie;
    private final String cookieSameSite;
    private final boolean partitionedCookie;

    public AuthController(
            AuthService authService,
            CookieCsrfTokenRepository csrfTokenRepository,
            @Value("${cleangas.security.cookie-secure:}") String secureCookieSetting,
            @Value("${cleangas.security.cookie-same-site:Strict}") String cookieSameSite,
            @Value("${cleangas.security.cookie-partitioned:false}") boolean partitionedCookie,
            Environment environment
    ) {
        this.authService = authService;
        this.csrfTokenRepository = csrfTokenRepository;
        this.secureCookie = secureCookieSetting.isBlank()
                ? !environment.acceptsProfiles(Profiles.of("dev"))
                : Boolean.parseBoolean(secureCookieSetting);
        this.cookieSameSite = cookieSameSite;
        this.partitionedCookie = partitionedCookie;
    }

    @GetMapping("/csrf")
    @Operation(
            summary = "Get a CSRF token",
            description = "Returns the raw CSRF token and its request header name. Send the token in that header with state-changing requests."
    )
    @ApiResponse(
            responseCode = "200",
            description = "CSRF token returned",
            content = @Content(schema = @Schema(implementation = CsrfTokenResponse.class))
    )
    public CsrfTokenResponse csrf(HttpServletRequest request, HttpServletResponse response) {
        CsrfToken csrfToken = csrfTokenRepository.loadToken(request);
        if (csrfToken == null) {
            csrfToken = csrfTokenRepository.generateToken(request);
            csrfTokenRepository.saveToken(csrfToken, request, response);
        }
        return new CsrfTokenResponse(csrfToken.getHeaderName(), csrfToken.getToken());
    }

    @GetMapping("/me")
    @Operation(
            summary = "Get the current user",
            description = "Returns the user associated with the JWT access cookie."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Current user returned"),
            @ApiResponse(responseCode = "401", description = "Missing, expired, or invalid access cookie")
    })
    public UserResponse currentUser(@AuthenticationPrincipal Jwt jwt) {
        return authService.getCurrentUser(Long.valueOf(jwt.getSubject()));
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Register an account", description = "Creates an account. Registration does not sign the user in.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Account created"),
            @ApiResponse(responseCode = "400", description = "Email, alias, or password is invalid"),
            @ApiResponse(responseCode = "403", description = "Missing or invalid CSRF token"),
            @ApiResponse(responseCode = "409", description = "Email or alias is already registered")
    })
    public UserResponse register(
            @io.swagger.v3.oas.annotations.parameters.RequestBody(
                    description = "Email, alias, and password for the new account",
                    required = true
            )
            @Valid @RequestBody RegisterRequest request
    ) {
        return authService.register(request);
    }

    @PostMapping("/login")
    @Operation(
            summary = "Log in",
            description = "Authenticates by alias and password and sets the HTTP-only JWT access cookie."
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "200",
                    description = "Login succeeded; access cookie set",
                    headers = @Header(name = "Set-Cookie", description = "HTTP-only cleangas_access JWT cookie")
            ),
            @ApiResponse(responseCode = "400", description = "Request validation failed"),
            @ApiResponse(responseCode = "403", description = "Missing or invalid CSRF token"),
            @ApiResponse(responseCode = "401", description = "Alias or password is invalid")
    })
    public AuthResponse login(
            @io.swagger.v3.oas.annotations.parameters.RequestBody(
                    description = "Account alias and password",
                    required = true
            )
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
    @Operation(summary = "Log out", description = "Clears the JWT access cookie.")
    @ApiResponses({
            @ApiResponse(
                    responseCode = "204",
                    description = "Access cookie cleared",
                    headers = @Header(name = "Set-Cookie", description = "Expired cleangas_access cookie")
            ),
            @ApiResponse(responseCode = "403", description = "Missing or invalid CSRF token")
    })
    public void logout(HttpServletResponse response) {
        response.addHeader(
                HttpHeaders.SET_COOKIE,
                accessCookie("", Duration.ZERO).toString()
        );
    }

    private ResponseCookie accessCookie(String value, Duration maxAge) {
        return ResponseCookie.from(CookieBearerTokenResolver.COOKIE_NAME, value)
                .httpOnly(true)
                .secure(secureCookie || partitionedCookie)
                .sameSite(cookieSameSite)
                .partitioned(partitionedCookie)
                .path("/")
                .maxAge(maxAge)
                .build();
    }

    public record CsrfTokenResponse(String headerName, String token) {}
}
