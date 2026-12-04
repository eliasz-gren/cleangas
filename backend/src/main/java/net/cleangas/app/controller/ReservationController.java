package net.cleangas.app.controller;

import net.cleangas.app.dto.ReservationRequest;
import net.cleangas.app.dto.ReservationResponse;
import net.cleangas.app.services.ReservationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;

@RestController
@RequestMapping("/api/reservations")
@Tag(name = "Reservations", description = "Create and manage charging reservations")
public class ReservationController {

    private final ReservationService service;

    public ReservationController(ReservationService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "List reservations", description = "Returns all reservations as a page.")
    @ApiResponse(responseCode = "200", description = "Reservation page returned")
    public Page<ReservationResponse> getAll(
            @PageableDefault(size = 10, sort = "id", direction = Sort.Direction.ASC)
            @ParameterObject Pageable pageable) {
        return service.getAll(pageable);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a reservation", description = "Returns one reservation by its ID.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Reservation returned"),
            @ApiResponse(responseCode = "404", description = "Reservation not found")
    })
    public ReservationResponse getById(
            @Parameter(description = "Reservation ID") @PathVariable Long id) {
        return service.getById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create a reservation", description = "Books a station for the requested time range.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Reservation created"),
            @ApiResponse(responseCode = "400", description = "Invalid time range or station is fully booked"),
            @ApiResponse(responseCode = "404", description = "User or station not found")
    })
    public ReservationResponse create(
            @io.swagger.v3.oas.annotations.parameters.RequestBody(
                    description = "User, station, and requested reservation time range",
                    required = true
            )
            @RequestBody ReservationRequest request) {
        return service.create(request);
    }

    @PatchMapping("/{id}/cancel")
    @Operation(summary = "Cancel a reservation", description = "Marks an existing reservation as cancelled.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Reservation cancelled"),
            @ApiResponse(responseCode = "400", description = "Reservation is already cancelled"),
            @ApiResponse(responseCode = "404", description = "Reservation not found")
    })
    public ReservationResponse cancel(
            @Parameter(description = "Reservation ID") @PathVariable Long id) {
        return service.cancel(id);
    }

    @GetMapping("/user/{userId}")
    @Operation(summary = "List reservations for a user", description = "Returns a page of reservations belonging to the user.")
    @ApiResponse(responseCode = "200", description = "Reservation page returned")
    public Page<ReservationResponse> getByUser(
            @Parameter(description = "User ID") @PathVariable Long userId,
            @PageableDefault(size = 10, sort = "id", direction = Sort.Direction.ASC)
            @ParameterObject Pageable pageable) {
        return service.getByUser(userId, pageable);
    }

    @GetMapping("/station/{stationId}")
    @Operation(summary = "List reservations for a station", description = "Returns a page of reservations for the station.")
    @ApiResponse(responseCode = "200", description = "Reservation page returned")
    public Page<ReservationResponse> getByStation(
            @Parameter(description = "Charging station ID") @PathVariable Long stationId,
            @PageableDefault(size = 10, sort = "id", direction = Sort.Direction.ASC)
            @ParameterObject Pageable pageable) {
        return service.getByStation(stationId, pageable);
    }

    @GetMapping("/availability")
    @Operation(summary = "Check station availability", description = "Checks whether the station has a connector available for the time range.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Availability returned"),
            @ApiResponse(responseCode = "400", description = "End time must be after start time"),
            @ApiResponse(responseCode = "404", description = "Station not found")
    })
    public boolean checkAvailability(
            @Parameter(description = "Charging station ID") @RequestParam Long stationId,
            @Parameter(description = "Start of the requested interval in ISO-8601 format")
            @RequestParam Instant startTime,
            @Parameter(description = "Exclusive end of the requested interval in ISO-8601 format")
            @RequestParam Instant endTime
    ) {
        return service.checkAvailability(stationId, startTime, endTime);
    }
}
