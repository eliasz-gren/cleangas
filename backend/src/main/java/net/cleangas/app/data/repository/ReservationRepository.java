package net.cleangas.app.data.repository;

import jakarta.persistence.LockModeType;
import net.cleangas.app.data.Reservation;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface ReservationRepository
        extends JpaRepository<Reservation, Long> {

    Page<Reservation> findByUserId(Long userId, Pageable pageable);

    Page<Reservation> findByStationId(Long stationId, Pageable pageable);

    @Query("""
            SELECT r
            FROM Reservation r
            WHERE r.station.id = :stationId
               AND r.status = 'CONFIRMED'
               AND r.startTime < :end
               AND r.endTime > :start
            """)
    List<Reservation> findConfirmedOverlapping(
            @Param("stationId") Long stationId,
            @Param("start") Instant start,
            @Param("end") Instant end
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM Reservation r WHERE r.id = :id")
    Optional<Reservation> findByIdForUpdate(@Param("id") Long id);
}
