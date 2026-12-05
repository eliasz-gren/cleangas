package net.cleangas.app.controller;

import net.cleangas.app.dto.ChargingStationResponse;
import net.cleangas.app.services.ChargingStationService;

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

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/stations")
@Tag(name = "Charging stations", description = "Browse charging stations")
public class ChargingStationController {

    private final ChargingStationService service;

    public ChargingStationController(ChargingStationService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(
            summary = "List charging stations",
            description = "Returns a page of charging stations, optionally filtered by city and vendor."
    )
    @ApiResponse(responseCode = "200", description = "Charging station page returned")
    public Page<ChargingStationResponse> getStations(
            @Parameter(description = "Filter by exact city name")
            @RequestParam(required = false) String city,
            @Parameter(description = "Filter by exact vendor name")
            @RequestParam(required = false) String vendor,
            @PageableDefault(
                    size = 10,
                    sort = "id",
                    direction = Sort.Direction.ASC
            ) @ParameterObject Pageable pageable
    ) {
        return service.getStations(city, vendor, pageable);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a charging station", description = "Returns one charging station by its ID.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Charging station returned"),
            @ApiResponse(responseCode = "404", description = "Charging station not found")
    })
    public ChargingStationResponse getStation(
            @Parameter(description = "Charging station ID") @PathVariable Long id
    ) {
        return service.getStation(id);
    }
}
