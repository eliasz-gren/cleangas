package net.cleangas.app.dto;

import jakarta.validation.constraints.NotNull;

import java.time.Instant;

public record ReservationRequest(
        @NotNull Long stationId,
        @NotNull Instant startTime,
        @NotNull Instant endTime
) {}
