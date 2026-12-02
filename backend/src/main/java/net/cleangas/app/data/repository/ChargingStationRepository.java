package net.cleangas.app.data.repository;

import jakarta.persistence.LockModeType;
import net.cleangas.app.data.ChargingStation;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ChargingStationRepository
        extends JpaRepository<ChargingStation, Long> {

    Page<ChargingStation> findByCity(String city, Pageable pageable);

    Page<ChargingStation> findByVendor(String vendor, Pageable pageable);

    Page<ChargingStation> findByCityAndVendor(
            String city,
            String vendor,
            Pageable pageable
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM ChargingStation s WHERE s.id = :id")
    Optional<ChargingStation> findByIdForUpdate(@Param("id") Long id);
}