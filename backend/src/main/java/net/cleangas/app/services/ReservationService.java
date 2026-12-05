
package net.cleangas.app.services;

import net.cleangas.app.data.ChargingStation;
import net.cleangas.app.data.Reservation;
import net.cleangas.app.data.User;
import net.cleangas.app.data.repository.ChargingStationRepository;
import net.cleangas.app.data.repository.ReservationRepository;
import net.cleangas.app.data.repository.UserRepository;
import net.cleangas.app.dto.ReservationRequest;
import net.cleangas.app.dto.ReservationResponse;
import net.cleangas.app.exceptions.InvalidReservationException;
import net.cleangas.app.exceptions.NotFoundException;
import net.cleangas.app.exceptions.ReservationConflictException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.Duration;

@Service
public class ReservationService {

    private final ReservationRepository repository;
    private final ChargingStationRepository stationRepository;
    private final UserRepository userRepository;

    public ReservationService(ReservationRepository repository,
                              ChargingStationRepository stationRepository,
                              UserRepository userRepository) {
        this.repository = repository;
        this.stationRepository = stationRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public Page<ReservationResponse> getAll(Pageable pageable) {
        return repository.findAll(pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public ReservationResponse getById(Long id) {
        return toResponse(repository.findById(id)
                .orElseThrow(() -> new NotFoundException("Reservation not found")));
    }

    @Transactional
    public ReservationResponse create(ReservationRequest request) {
        Instant start = request.startTime();
        Instant end = request.endTime();
        validateReservationRange(start, end);

        ChargingStation station = stationRepository
                .findByIdForUpdate(request.stationId())
                .orElseThrow(() -> new NotFoundException("Station not found"));

        User user = userRepository.findById(request.userId())
                .orElseThrow(() -> new NotFoundException("User not found"));

        if (!hasAvailableConnectors(station, start, end)) {
            throw new ReservationConflictException("Station is fully booked");
        }

        Reservation reservation = Reservation.builder()
                .user(user)
                .station(station)
                .startTime(start)
                .endTime(end)
                .status(Reservation.ReservationStatus.CONFIRMED)
                .build();

        return toResponse(repository.save(reservation));
    }

    @Transactional
    public ReservationResponse cancel(Long reservationId) {
        Reservation reservation = repository.findByIdForUpdate(reservationId)
                .orElseThrow(() -> new NotFoundException("Reservation not found"));

        stationRepository.findByIdForUpdate(
                reservation.getStation().getId()
        ).orElseThrow(() -> new NotFoundException("Station not found"));

        if (reservation.getStatus() == Reservation.ReservationStatus.CANCELLED) {
            throw new ReservationConflictException("Reservation is already cancelled");
        }

        reservation.setStatus(Reservation.ReservationStatus.CANCELLED);

        return toResponse(reservation);
    }

    @Transactional(readOnly = true)
    public Page<ReservationResponse> getByUser(Long userId, Pageable pageable) {
        return repository.findByUserId(userId, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<ReservationResponse> getByStation(Long stationId, Pageable pageable) {
        return repository.findByStationId(stationId, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public boolean checkAvailability(Long stationId, Instant start, Instant end) {
        validateReservationRange(start, end);

        ChargingStation station = stationRepository.findById(stationId)
                .orElseThrow(() -> new NotFoundException("Station not found"));

        return hasAvailableConnectors(station, start, end);
    }

    private void validateReservationRange(Instant start, Instant end) {
        if (!end.isAfter(start)) {
            throw new InvalidReservationException("End time must be after start time");
        }
        if (!start.isAfter(Instant.now())) {
            throw new InvalidReservationException("Reservation must start in the future");
        }
        if (Duration.between(start, end).compareTo(Duration.ofHours(6)) > 0) {
            throw new InvalidReservationException("Reservations cannot be longer than 6 hours");
        }
    }

    private boolean hasAvailableConnectors(
            ChargingStation station,
            Instant start,
            Instant end
    ) {
        long booked = repository.countOverlapping(
                station.getId(), start, end
        );

        return booked < station.getConnectorAmount();
    }

    private ReservationResponse toResponse(Reservation reservation) {
        return new ReservationResponse(
                reservation.getId(),
                reservation.getUser().getId(),
                reservation.getStation().getId(),
                reservation.getStation().getAddress(),
                reservation.getStation().getCity(),
                reservation.getStartTime(),
                reservation.getEndTime(),
                reservation.getStatus()
        );
    }
}
