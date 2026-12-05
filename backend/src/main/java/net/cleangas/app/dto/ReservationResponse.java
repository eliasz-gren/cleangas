package net.cleangas.app.dto;

import net.cleangas.app.data.Reservation;

import java.time.Instant;

public record ReservationResponse(
        Long id,
        Long stationId,
        String stationAddress,
        String stationCity,
        Instant startTime,
        Instant endTime,
        Reservation.ReservationStatus status,
        boolean isMine
) {}
