
package net.cleangas.app.controller;

import net.cleangas.app.dto.ChargingStationResponse;
import net.cleangas.app.services.ChargingStationService;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/stations")
public class ChargingStationController {

    private final ChargingStationService service;

    public ChargingStationController(ChargingStationService service) {
        this.service = service;
    }

    @GetMapping
    public List<ChargingStationResponse> getStations(
            @RequestParam(required = false) String city
    ) {
        if (city != null && !city.isBlank()) {
            return service.getStationsByCity(city);
        }

        return service.getAllStations();
    }
}
