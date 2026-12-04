
package net.cleangas.app.services;

import net.cleangas.app.data.ChargingStation;
import net.cleangas.app.data.User;
import net.cleangas.app.data.repository.ChargingStationRepository;
import net.cleangas.app.data.repository.ReservationRepository;
import net.cleangas.app.dto.ChargingStationResponse;
import net.cleangas.app.dto.ReservationRequest;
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
import java.util.HashSet;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Testcontainers
class ChargingStationServiceIntegrationTest {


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


    // ChargingStationService tests

    @Test
    void stationServiceReturnsAllStations() {
        // Given
        List<Long> existingStationIds = stationRepository.findAll().stream()
                .map(ChargingStation::getId)
                .toList();
        ChargingStation firstCreated = createStation(2);
        ChargingStation secondCreated = createStation(4);
        HashSet<Long> expectedStationIds = new HashSet<>(existingStationIds);
        expectedStationIds.add(firstCreated.getId());
        expectedStationIds.add(secondCreated.getId());
        Pageable pageable = PageRequest.of(
                0, expectedStationIds.size(), Sort.by("id").ascending()
        );

        // When
        Page<ChargingStationResponse> stations =
                stationService.getStations(null, null, pageable);

        // Then
        assertEquals(expectedStationIds.size(), stations.getTotalElements());
        assertEquals(
                expectedStationIds,
                stations.getContent().stream()
                        .map(ChargingStationResponse::id)
                        .collect(Collectors.toSet())
        );
    }

    @Test
    void stationServiceFiltersStationsByCity() {
        // Given
        String city = "CityFilter-" + UUID.randomUUID();
        ChargingStation matchingStation = createStation(2, city, "CleanGas");
        createStation(2, "OtherCity-" + UUID.randomUUID(), "CleanGas");
        Pageable pageable = PageRequest.of(0, 10);

        // When
        Page<ChargingStationResponse> stations =
                stationService.getStations(city, null, pageable);

        // Then
        assertEquals(1, stations.getTotalElements());
        assertEquals(List.of(matchingStation.getId()), stations.getContent()
                .stream().map(ChargingStationResponse::id).toList());
    }

    @Test
    void stationServiceFiltersStationsByVendor() {
        // Given
        String vendor = "VendorFilter-" + UUID.randomUUID();
        ChargingStation matchingStation = createStation(2, "Wroclaw", vendor);
        createStation(2, "Wroclaw", "OtherVendor-" + UUID.randomUUID());
        Pageable pageable = PageRequest.of(0, 10);

        // When
        Page<ChargingStationResponse> stations =
                stationService.getStations(null, vendor, pageable);

        // Then
        assertEquals(1, stations.getTotalElements());
        assertEquals(List.of(matchingStation.getId()), stations.getContent()
                .stream().map(ChargingStationResponse::id).toList());
    }

    @Test
    void stationServiceFiltersStationsByCityAndVendor() {
        // Given
        String city = "CombinedFilter-" + UUID.randomUUID();
        String vendor = "CombinedFilter-" + UUID.randomUUID();
        ChargingStation matchingStation = createStation(2, city, vendor);
        createStation(2, city, "DifferentVendor-" + UUID.randomUUID());
        createStation(2, "DifferentCity-" + UUID.randomUUID(), vendor);
        Pageable pageable = PageRequest.of(0, 10);

        // When
        Page<ChargingStationResponse> stations =
                stationService.getStations(city, vendor, pageable);

        // Then
        assertEquals(1, stations.getTotalElements());
        assertEquals(List.of(matchingStation.getId()), stations.getContent()
                .stream().map(ChargingStationResponse::id).toList());
    }

    @Test
    void stationServiceReturnsCorrectPage() {
        // Given
        String uniqueCity = "PageTest-" + UUID.randomUUID();
        List<ChargingStation> createdStations = List.of(
                createStation(2, uniqueCity, "CleanGas"),
                createStation(2, uniqueCity, "CleanGas"),
                createStation(2, uniqueCity, "CleanGas")
        );
        List<Long> expectedPageIds = createdStations.stream()
                .map(ChargingStation::getId)
                .sorted()
                .limit(2)
                .toList();
        Pageable pageable = PageRequest.of(
                0, 2, Sort.by("id").ascending()
        );

        // When
        Page<ChargingStationResponse> result =
                stationService.getStations(uniqueCity, null, pageable);

        // Then
        assertEquals(expectedPageIds, result.getContent().stream()
                .map(ChargingStationResponse::id)
                .toList());
        assertEquals(2, result.getContent().size());
        assertEquals(2, result.getSize());
        assertEquals(0, result.getNumber());
        assertEquals(3, result.getTotalElements());
        assertEquals(2, result.getTotalPages());
    }


}
