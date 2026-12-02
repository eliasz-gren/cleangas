
package net.cleangas.app.services;

import net.cleangas.app.data.ChargingStation;
import net.cleangas.app.data.Reservation;
import net.cleangas.app.data.User;
import net.cleangas.app.data.repository.ChargingStationRepository;
import net.cleangas.app.data.repository.ReservationRepository;
import net.cleangas.app.dto.ChargingStationResponse;
import net.cleangas.app.dto.ReservationRequest;
import net.cleangas.app.dto.ReservationResponse;
import net.cleangas.app.exceptions.NotFoundException;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Testcontainers
class ApplicationServicesIntegrationTest {

    @Container
    static final PostgreSQLContainer<?> postgres =
            new PostgreSQLContainer<>("postgres:16-alpine");

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
    }

    @Autowired
    private UserService userService;

    @Autowired
    private ChargingStationService stationService;

    @Autowired
    private ReservationService reservationService;

    @Autowired
    private ChargingStationRepository stationRepository;

    @Autowired
    private ReservationRepository reservationRepository;

    private final Instant start = Instant.parse("2027-06-01T10:00:00Z");
    private final Instant end = Instant.parse("2027-06-01T12:00:00Z");

    // Helpers

    private User createUser() {
        String unique = UUID.randomUUID().toString();
        return userService.create(
                new User(unique + "@test.com", "user-" + unique)
        );
    }

    private ChargingStation createStation(int connectors) {
        return createStation(connectors, "Wroclaw", "CleanGas");
    }

    private ChargingStation createStation(
            int connectors,
            String city,
            String vendor
    ) {
        ChargingStation station = ChargingStation.builder()
                .longitude(new BigDecimal("17.06100000"))
                .latitude(new BigDecimal("51.11000000"))
                .address("Test Street " + UUID.randomUUID())
                .city(city)
                .vendor(vendor)
                .power(150)
                .connectorAmount(connectors)
                .connectorType("CCS")
                .pricePerKwh(new BigDecimal("3.7000"))
                .build();

        return stationRepository.save(station);
    }

    private ReservationRequest request(
            User user,
            ChargingStation station,
            Instant start,
            Instant end
    ) {
        return new ReservationRequest(
                user.getId(),
                station.getId(),
                start,
                end
        );
    }


    // UserService tests

    @Test
    void userServiceCreatesAndRetrievesUser() {
        // Given
        User user = createUser();

        // When
        User result = userService.getById(user.getId());

        // Then
        assertEquals(user.getId(), result.getId());
        assertEquals(user.getEmail(), result.getEmail());
        assertEquals(user.getAlias(), result.getAlias());
    }

    @Test
    void userServiceReturnsAllUsers() {
        // Given
        createUser();
        createUser();

        // When
        List<User> users = userService.getAll();

        // Then
        assertTrue(users.size() >= 2);
    }

    @Test
    void userServiceThrowsWhenUserDoesNotExist() {
        // Given
        Long nonexistentUserId = -999L;

        // When & Then
        assertThrows(
                NotFoundException.class,
                () -> userService.getById(nonexistentUserId)
        );
    }

    @Test
    void userServiceDeletesUser() {
        // Given
        User user = createUser();

        // When
        userService.delete(user.getId());

        // Then
        assertFalse(userServiceExists(user.getId()));
    }

    private boolean userServiceExists(Long userId) {
        try {
            userService.getById(userId);
            return true;
        } catch (NotFoundException exception) {
            return false;
        }
    }


    // ChargingStationService tests

    @Test
    void stationServiceReturnsAllStations() {
        // Given
        createStation(2);
        createStation(4);
        Pageable pageable = PageRequest.of(
                0, 10, Sort.by("id").ascending()
        );

        // When
        Page<ChargingStationResponse> stations =
                stationService.getStations(null, null, pageable);

        // Then
        assertTrue(stations.getTotalElements() >= 2);
        assertFalse(stations.getContent().isEmpty());
        assertTrue(stations.getContent().size() <= 10);
    }

    @Test
    void stationServiceFiltersStationsByCity() {
        // Given
        createStation(2);
        Pageable pageable = PageRequest.of(0, 10);

        // When
        Page<ChargingStationResponse> stations =
                stationService.getStations("Wroclaw", null, pageable);

        // Then
        assertFalse(stations.getContent().isEmpty());
        assertTrue(
                stations.getContent().stream().allMatch(
                        station -> station.city().equals("Wroclaw")
                )
        );
    }

    @Test
    void stationServiceFiltersStationsByVendor() {
        // Given
        createStation(2, "Wroclaw", "GreenVolts");
        Pageable pageable = PageRequest.of(0, 10);

        // When
        Page<ChargingStationResponse> stations =
                stationService.getStations(null, "GreenVolts", pageable);

        // Then
        assertFalse(stations.getContent().isEmpty());
        assertTrue(
                stations.getContent().stream().allMatch(
                        station -> station.vendor().equals("GreenVolts")
                )
        );
    }

    @Test
    void stationServiceFiltersStationsByCityAndVendor() {
        // Given
        createStation(2, "Gdansk", "GreenVolts");
        Pageable pageable = PageRequest.of(0, 10);

        // When
        Page<ChargingStationResponse> stations =
                stationService.getStations("Gdansk", "GreenVolts", pageable);

        // Then
        assertFalse(stations.getContent().isEmpty());
        assertTrue(
                stations.getContent().stream().allMatch(
                        station -> station.city().equals("Gdansk")
                                && station.vendor().equals("GreenVolts")
                )
        );
    }

    @Test
    void stationServiceReturnsCorrectPage() {
        // Given
        createStation(2);
        createStation(2);
        createStation(2);
        Pageable pageable = PageRequest.of(
                0, 2, Sort.by("id").ascending()
        );

        // When
        Page<ChargingStationResponse> result =
                stationService.getStations(null, null, pageable);

        // Then
        assertEquals(2, result.getContent().size());
        assertEquals(2, result.getSize());
        assertEquals(0, result.getNumber());
        assertTrue(result.getTotalElements() >= 3);
        assertTrue(result.getTotalPages() >= 2);
    }


    // ReservationService tests

    @Test
    void reservationServiceCreatesReservation() {
        // Given
        User user = createUser();
        ChargingStation station = createStation(2);
        ReservationRequest request = request(user, station, start, end);

        // When
        ReservationResponse result = reservationService.create(request);

        // Then
        assertNotNull(result.id());
        assertEquals(user.getId(), result.userId());
        assertEquals(station.getId(), result.stationId());
        assertEquals(
                Reservation.ReservationStatus.CONFIRMED,
                result.status()
        );
        assertTrue(reservationRepository.existsById(result.id()));
    }

    @Test
    void reservationServiceRejectsInvalidTimeRange() {
        // Given
        User user = createUser();
        ChargingStation station = createStation(2);
        ReservationRequest request = request(user, station, end, start);

        // When & Then
        assertThrows(
                IllegalArgumentException.class,
                () -> reservationService.create(request)
        );
    }

    @Test
    void reservationServiceRejectsNonexistentStation() {
        // Given
        User user = createUser();
        ReservationRequest request =
                new ReservationRequest(user.getId(), -999L, start, end);

        // When & Then
        assertThrows(
                NotFoundException.class,
                () -> reservationService.create(request)
        );
    }

    @Test
    void reservationServiceRejectsNonexistentUser() {
        // Given
        ChargingStation station = createStation(2);
        ReservationRequest request =
                new ReservationRequest(-999L, station.getId(), start, end);

        // When & Then
        assertThrows(
                NotFoundException.class,
                () -> reservationService.create(request)
        );
    }

    @Test
    void reservationServiceRejectsOverbooking() {
        // Given
        User user1 = createUser();
        User user2 = createUser();
        User user3 = createUser();
        ChargingStation station = createStation(2);

        ReservationRequest request1 = request(user1, station, start, end);
        ReservationRequest request2 = request(user2, station, start, end);
        ReservationRequest request3 = request(user3, station, start, end);

        // When
        reservationService.create(request1);
        reservationService.create(request2);

        // Then
        assertThrows(
                IllegalStateException.class,
                () -> reservationService.create(request3)
        );
    }

    @Test
    void reservationServiceAllowsAdjacentReservations() {
        // Given
        User user1 = createUser();
        User user2 = createUser();
        ChargingStation station = createStation(1);

        ReservationRequest firstRequest =
                request(user1, station, start, end);

        ReservationRequest secondRequest =
                request(user2, station, end, end.plusSeconds(3600));

        // When
        reservationService.create(firstRequest);
        ReservationResponse result =
                reservationService.create(secondRequest);

        // Then
        assertNotNull(result.id());
    }

    @Test
    void reservationServiceCancelsReservation() {
        // Given
        User user = createUser();
        ChargingStation station = createStation(1);

        ReservationResponse created = reservationService.create(
                request(user, station, start, end)
        );

        // When
        ReservationResponse cancelled =
                reservationService.cancel(created.id());

        // Then
        assertEquals(
                Reservation.ReservationStatus.CANCELLED,
                cancelled.status()
        );
    }

    @Test
    void reservationServiceRejectsDoubleCancellation() {
        // Given
        User user = createUser();
        ChargingStation station = createStation(1);

        ReservationResponse created = reservationService.create(
                request(user, station, start, end)
        );

        reservationService.cancel(created.id());

        // When & Then
        assertThrows(
                IllegalStateException.class,
                () -> reservationService.cancel(created.id())
        );
    }

    @Test
    void reservationServiceAllowsBookingAfterCancellation() {
        // Given
        User user1 = createUser();
        User user2 = createUser();
        ChargingStation station = createStation(1);

        ReservationResponse first = reservationService.create(
                request(user1, station, start, end)
        );

        reservationService.cancel(first.id());

        // When
        ReservationResponse second = reservationService.create(
                request(user2, station, start, end)
        );

        // Then
        assertNotNull(second.id());
        assertEquals(
                Reservation.ReservationStatus.CONFIRMED,
                second.status()
        );
    }

    @Test
    void reservationServiceChecksAvailabilityUsingStationId() {
        // Given
        User user = createUser();
        ChargingStation station = createStation(2);

        // When
        boolean availableBeforeBooking =
                reservationService.checkAvailability(
                        station.getId(), start, end
                );

        reservationService.create(request(user, station, start, end));

        boolean availableAfterBooking =
                reservationService.checkAvailability(
                        station.getId(), start, end
                );

        // Then
        assertTrue(availableBeforeBooking);
        assertTrue(availableAfterBooking);
    }

    @Test
    void reservationServiceReportsUnavailableWhenAllConnectorsBookedUsingStationId() {
        // Given
        User user1 = createUser();
        User user2 = createUser();
        ChargingStation station = createStation(2);

        // When
        reservationService.create(request(user1, station, start, end));
        reservationService.create(request(user2, station, start, end));

        boolean available = reservationService.checkAvailability(
                station.getId(), start, end
        );

        // Then
        assertFalse(available);
    }

    @Test
    void reservationServiceRejectsAvailabilityCheckForNonexistentStation() {
        // Given
        Long nonexistentStationId = -999L;

        // When & Then
        assertThrows(
                NotFoundException.class,
                () -> reservationService.checkAvailability(
                        nonexistentStationId, start, end
                )
        );
    }

    @Test
    void reservationServiceRejectsInvalidAvailabilityTimeRange() {
        // Given
        ChargingStation station = createStation(2);

        // When & Then
        assertThrows(
                IllegalArgumentException.class,
                () -> reservationService.checkAvailability(
                        station.getId(), end, start
                )
        );
    }

    @Test
    void reservationServiceReturnsAllReservationsPaginated() {
        User user = createUser();
        ChargingStation station = createStation(3);

        reservationService.create(request(user, station, start, end));
        reservationService.create(request(user, station, start.plusSeconds(7200), end.plusSeconds(7200)));
        reservationService.create(request(user, station, start.plusSeconds(14400), end.plusSeconds(14400)));

        Pageable pageable = PageRequest.of(
                0, 2, Sort.by("id").ascending()
        );

        Page<ReservationResponse> result = reservationService.getAll(pageable);

        assertEquals(2, result.getContent().size());
        assertEquals(2, result.getSize());
        assertEquals(0, result.getNumber());
        assertTrue(result.getTotalElements() >= 3);
        assertTrue(result.getTotalPages() >= 2);
    }

    @Test
    void reservationServiceReturnsSecondPage() {
        User user = createUser();
        ChargingStation station = createStation(3);

        reservationService.create(request(user, station, start, end));
        reservationService.create(request(user, station, start.plusSeconds(7200), end.plusSeconds(7200)));
        reservationService.create(request(user, station, start.plusSeconds(14400), end.plusSeconds(14400)));

        Pageable firstPage = PageRequest.of(
                0, 2, Sort.by("id").ascending()
        );
        Pageable secondPage = PageRequest.of(
                1, 2, Sort.by("id").ascending()
        );

        Page<ReservationResponse> firstResult =
                reservationService.getByUser(user.getId(), firstPage);
        Page<ReservationResponse> secondResult =
                reservationService.getByUser(user.getId(), secondPage);

        assertEquals(2, firstResult.getContent().size());
        assertEquals(1, secondResult.getContent().size());
        assertEquals(1, secondResult.getNumber());
    }

    @Test
    void reservationServiceReturnsReservationsByUser() {
        // Given
        User user = createUser();
        ChargingStation station = createStation(2);

        reservationService.create(request(user, station, start, end));

        // When
        Pageable pageable = PageRequest.of(
                0, 10, Sort.by("id").ascending()
        );
        Page<ReservationResponse> results =
                reservationService.getByUser(user.getId(), pageable);

        // Then
        assertEquals(1, results.getContent().size());
        assertEquals(user.getId(), results.getContent().getFirst().userId());
        assertEquals(1, results.getTotalElements());
        assertEquals(1, results.getTotalPages());
    }

    @Test
    void reservationServiceReturnsReservationsByStation() {
        // Given
        User user = createUser();
        ChargingStation station = createStation(2);

        reservationService.create(request(user, station, start, end));

        // When
        Pageable pageable = PageRequest.of(
                0, 10, Sort.by("id").ascending()
        );
        Page<ReservationResponse> results =
                reservationService.getByStation(station.getId(), pageable);

        // Then
        assertEquals(1, results.getContent().size());
        assertEquals(station.getId(), results.getContent().getFirst().stationId());
        assertEquals(1, results.getTotalElements());
        assertEquals(1, results.getTotalPages());
    }
}
