
package net.cleangas.app.services;

import net.cleangas.app.data.ChargingStation;
import net.cleangas.app.data.User;
import net.cleangas.app.data.repository.ChargingStationRepository;
import net.cleangas.app.data.repository.ReservationRepository;
import net.cleangas.app.dto.ReservationRequest;
import net.cleangas.app.exceptions.NotFoundException;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Testcontainers
class UserServiceIntegrationTest {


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
        List<Long> existingUserIds = userService.getAll().stream()
                .map(User::getId)
                .toList();
        User firstCreated = createUser();
        User secondCreated = createUser();

        // When
        List<User> users = userService.getAll();

        // Then
        HashSet<Long> expectedUserIds = new HashSet<>(existingUserIds);
        expectedUserIds.add(firstCreated.getId());
        expectedUserIds.add(secondCreated.getId());
        assertEquals(
                expectedUserIds,
                users.stream().map(User::getId).collect(java.util.stream.Collectors.toSet())
        );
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


}
