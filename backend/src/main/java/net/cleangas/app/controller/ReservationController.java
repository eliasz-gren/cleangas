package net.cleangas.app.controller;

import net.cleangas.app.data.ChargingStation;
import net.cleangas.app.dto.ReservationRequest;
import net.cleangas.app.dto.ReservationResponse;
import net.cleangas.app.services.ReservationService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;

@RestController
@RequestMapping("/api/reservations")
public class ReservationController {

    private final ReservationService service;

    public ReservationController(ReservationService service) {
        this.service = service;
    }

    // GET /api/reservations
    @GetMapping
    public Page<ReservationResponse> getAll(
            @PageableDefault(size = 10, sort = "id", direction = Sort.Direction.ASC)
            Pageable pageable) {
        return service.getAll(pageable);
    }

    // GET /api/reservations/{id}
    @GetMapping("/{id}")
    public ReservationResponse getById(@PathVariable Long id) {
        return service.getById(id);
    }

    // POST /api/reservations
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReservationResponse create(@RequestBody ReservationRequest request) {
        return service.create(request);
    }

    // PATCH /api/reservations/{id}/cancel
    @PatchMapping("/{id}/cancel")
    public ReservationResponse cancel(@PathVariable Long id) {
        return service.cancel(id);
    }

    // GET /api/reservations/user/{userId}
    @GetMapping("/user/{userId}")
    public Page<ReservationResponse> getByUser(
            @PathVariable Long userId,
            @PageableDefault(size = 10, sort = "id", direction = Sort.Direction.ASC)
            Pageable pageable) {
        return service.getByUser(userId, pageable);
    }

    // GET /api/reservations/station/{stationId}
    @GetMapping("/station/{stationId}")
    public Page<ReservationResponse> getByStation(
            @PathVariable Long stationId,
            @PageableDefault(size = 10, sort = "id", direction = Sort.Direction.ASC)
            Pageable pageable) {
        return service.getByStation(stationId, pageable);
    }

    // GET /api/reservations/availability
    @GetMapping("/availability")
    public boolean checkAvailability(
            @RequestParam Long stationId,
            @RequestParam Instant startTime,
            @RequestParam Instant endTime
    ) {
        return service.checkAvailability(stationId, startTime, endTime);
    }
}