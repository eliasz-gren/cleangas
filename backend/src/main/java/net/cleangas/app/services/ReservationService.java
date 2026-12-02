package net.cleangas.app.services;

import net.cleangas.app.data.ChargingStation;
import net.cleangas.app.data.Reservation;
import net.cleangas.app.data.repository.ChargingStationRepository;
import net.cleangas.app.data.repository.ReservationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class ReservationService {

    private final ReservationRepository repository;
    private final ChargingStationRepository stationRepository;

    public ReservationService(ReservationRepository repository, ChargingStationRepository stationRepository) {
        this.repository = repository;
        this.stationRepository = stationRepository;
    }

    public List<Reservation> getAll() {
        return repository.findAll();
    }

    public Reservation getById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Reservation not found"));
    }

    @Transactional
    public Reservation create(Reservation reservation) {
        Instant start = reservation.getStartTime();
        Instant end = reservation.getEndTime();

        if (!end.isAfter(start)) {
            throw new IllegalArgumentException(
                    "End time must be after start time"
            );
        }

        ChargingStation station = stationRepository
                .findByIdForUpdate(reservation.getStation().getId())
                .orElseThrow(() -> new RuntimeException("Station not found"));

        long booked = repository.countOverlapping(
                station.getId(), start, end
        );

        if (booked >= station.getConnectorAmount()) {
            throw new IllegalStateException(
                    "Station has no available connectors during this period"
            );
        }

        return repository.save(reservation);
    }

    @Transactional
    public Reservation cancel(Long reservationId) {
        Reservation reservation = repository.findByIdForUpdate(reservationId)
                .orElseThrow(() -> new RuntimeException("Reservation not found"));

        stationRepository.findByIdForUpdate(
                reservation.getStation().getId()
        ).orElseThrow(() -> new RuntimeException("Station not found")); // lock the station

        if (reservation.getStatus() == Reservation.ReservationStatus.CANCELLED) {
            throw new IllegalStateException("Reservation is already cancelled");
        }

        reservation.setStatus(Reservation.ReservationStatus.CANCELLED);

        return reservation;
    }

    public List<Reservation> getByUser(Long userId) {
        return repository.findByUserId(userId);
    }

    public List<Reservation> getByStation(Long stationId) {
        return repository.findByStationId(stationId);
    }

    public boolean checkAvailability(ChargingStation station, Instant start, Instant end) {
        long booked = repository.countOverlapping(
                station.getId(), start, end
        );

        return booked < station.getConnectorAmount();
    }
}