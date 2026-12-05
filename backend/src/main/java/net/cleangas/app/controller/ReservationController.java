package net.cleangas.app.controller;

import jakarta.validation.Valid;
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
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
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

    @GetMapping("/me")
    @Operation(summary = "List my reservations", description = "Returns reservations belonging to the authenticated user.")
    @ApiResponse(responseCode = "200", description = "Reservation page returned")
    public Page<ReservationResponse> getMine(
            @AuthenticationPrincipal Jwt jwt,
            @PageableDefault(size = 10, sort = "id", direction = Sort.Direction.ASC)
            @ParameterObject Pageable pageable) {
        return service.getMine(userId(jwt), pageable);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a reservation", description = "Returns one reservation by its ID.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Reservation returned"),
            @ApiResponse(responseCode = "404", description = "Reservation not found")
    })
    public ReservationResponse getById(
            @AuthenticationPrincipal Jwt jwt,
            @Parameter(description = "Reservation ID") @PathVariable Long id) {
        return service.getById(id, userId(jwt));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create a reservation", description = "Books a station for the requested time range.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Reservation created"),
            @ApiResponse(responseCode = "400", description = "Invalid time range"),
            @ApiResponse(responseCode = "404", description = "Station not found"),
            @ApiResponse(responseCode = "409", description = "Station is fully booked")
    })
    public ReservationResponse create(
            @io.swagger.v3.oas.annotations.parameters.RequestBody(
                    description = "Station and requested reservation time range; user is taken from the authenticated account",
                    required = true
            )
            @Valid @RequestBody ReservationRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return service.create(request, userId(jwt));
    }

    @PatchMapping("/{id}/cancel")
    @Operation(summary = "Cancel a reservation", description = "Marks an existing reservation as cancelled.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Reservation cancelled"),
            @ApiResponse(responseCode = "404", description = "Reservation not found or not owned by the current user"),
            @ApiResponse(responseCode = "409", description = "Reservation is already cancelled")
    })
    public ReservationResponse cancel(
            @AuthenticationPrincipal Jwt jwt,
            @Parameter(description = "Reservation ID") @PathVariable Long id) {
        return service.cancel(id, userId(jwt));
    }

    @GetMapping("/station/{stationId}")
    @Operation(summary = "List reservations for a station", description = "Returns a page of reservations for the station.")
    @ApiResponse(responseCode = "200", description = "Reservation page returned")
    public Page<ReservationResponse> getByStation(
            @AuthenticationPrincipal Jwt jwt,
            @Parameter(description = "Charging station ID") @PathVariable Long stationId,
            @PageableDefault(size = 10, sort = "id", direction = Sort.Direction.ASC)
            @ParameterObject Pageable pageable) {
        return service.getByStation(stationId, userId(jwt), pageable);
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

    private Long userId(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }
}
