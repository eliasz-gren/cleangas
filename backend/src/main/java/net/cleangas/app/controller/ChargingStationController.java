package net.cleangas.app.controller;

import net.cleangas.app.dto.ChargingStationResponse;
import net.cleangas.app.services.ChargingStationService;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/stations")
public class ChargingStationController {

    private final ChargingStationService service;

    public ChargingStationController(ChargingStationService service) {
        this.service = service;
    }

    @GetMapping
    public Page<ChargingStationResponse> getStations(
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String vendor,
            @PageableDefault(
                    size = 10,
                    sort = "id",
                    direction = Sort.Direction.ASC
            ) Pageable pageable
    ) {
        return service.getStations(city, vendor, pageable);
    }
}