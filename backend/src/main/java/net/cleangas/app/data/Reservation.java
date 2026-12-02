package net.cleangas.app.data;

import jakarta.persistence.*;
import lombok.Builder;

import java.time.Instant;

@Entity
@Table(name = "reservations")
public class Reservation {

    public enum ReservationStatus {
        CONFIRMED,
        CANCELLED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "station_id", nullable = false)
    private ChargingStation station;

    @Column(nullable = false)
    private Instant startTime;

    @Column(nullable = false)
    private Instant endTime;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ReservationStatus status;

    protected Reservation(){

    }

    @Builder
    public Reservation(Long id, User user, ChargingStation station, Instant startTime, Instant endTime, ReservationStatus status) {
        this.id = id;
        this.user = user;
        this.station = station;
        this.startTime = startTime;
        this.endTime = endTime;
        this.status = status;
    }
}
