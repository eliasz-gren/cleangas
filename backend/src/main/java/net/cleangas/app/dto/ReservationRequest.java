package net.cleangas.app.dto;

import java.time.Instant;

public record ReservationRequest(
        Long userId,
        Long stationId,
        Instant startTime,
        Instant endTime
) {}