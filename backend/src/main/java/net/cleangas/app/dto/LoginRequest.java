package net.cleangas.app.dto;

import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
        @NotBlank String alias,
        @NotBlank String password
) {}
