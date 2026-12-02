package net.cleangas.app.controller;

import net.cleangas.app.data.Reservation;
import net.cleangas.app.dto.ReservationRequest;
import net.cleangas.app.dto.ReservationResponse;
import net.cleangas.app.services.ReservationService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/reservations")
public class ReservationController {

    private final ReservationService service;

    public ReservationController(ReservationService service) {
        this.service = service;
    }

    // GET /api/reservations
    @GetMapping
    public List<ReservationResponse> getAll() {
        return service.getAll();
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
    public List<ReservationResponse> getByUser(@PathVariable Long userId) {
        return service.getByUser(userId);
    }

    // GET /api/reservations/station/{stationId}
    @GetMapping("/station/{stationId}")
    public List<ReservationResponse> getByStation(@PathVariable Long stationId) {
        return service.getByStation(stationId);
    }
}