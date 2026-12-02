package net.cleangas.app.services;

import net.cleangas.app.data.ChargingStation;
import net.cleangas.app.data.Reservation;
import net.cleangas.app.data.User;
import net.cleangas.app.data.repository.ChargingStationRepository;
import net.cleangas.app.data.repository.ReservationRepository;
import net.cleangas.app.data.repository.UserRepository;
import net.cleangas.app.dto.ReservationRequest;
import net.cleangas.app.dto.ReservationResponse;
import net.cleangas.app.exceptions.NotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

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
    public List<ReservationResponse> getAll() {
        return repository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public ReservationResponse getById(Long id) {
        return toResponse(repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Reservation not found")));
    }

    @Transactional
    public ReservationResponse create(ReservationRequest request) {
        Instant start = request.startTime();
        Instant end = request.endTime();

        if (!end.isAfter(start)) {
            throw new IllegalArgumentException("End time must be after start time");
        }

        ChargingStation station = stationRepository
                .findByIdForUpdate(request.stationId())
                .orElseThrow(() -> new NotFoundException("Station not found"));

        User user = userRepository.findById(request.userId())
                .orElseThrow(() -> new NotFoundException("User not found"));

        long booked = repository.countOverlapping(
                station.getId(), start, end
        );

        if (booked >= station.getConnectorAmount()) {
            throw new IllegalStateException("Station is fully booked");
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
        ).orElseThrow(() -> new NotFoundException("Station not found")); // lock the station

        if (reservation.getStatus() == Reservation.ReservationStatus.CANCELLED) {
            throw new IllegalStateException("Reservation is already cancelled");
        }

        reservation.setStatus(Reservation.ReservationStatus.CANCELLED);

        return toResponse(reservation);
    }

    @Transactional(readOnly = true)
    public List<ReservationResponse> getByUser(Long userId) {
        return repository.findByUserId(userId).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<ReservationResponse> getByStation(Long stationId) {
        return repository.findByStationId(stationId).stream().map(this::toResponse).toList();
    }

    public boolean checkAvailability(ChargingStation station, Instant start, Instant end) {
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