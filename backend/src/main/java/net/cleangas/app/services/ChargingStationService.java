package net.cleangas.app.services;

import net.cleangas.app.data.repository.ChargingStationRepository;
import net.cleangas.app.dto.ChargingStationResponse;
import net.cleangas.app.exceptions.NotFoundException;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

@Service
public class ChargingStationService {

    private final ChargingStationRepository repository;

    public ChargingStationService(ChargingStationRepository repository) {
        this.repository = repository;
    }

    public Page<ChargingStationResponse> getStations(
            String city,
            String vendor,
            Pageable pageable
    ) {
        if (city != null && !city.isBlank()
                && vendor != null && !vendor.isBlank()) {

            return repository.findByCityAndVendor(city, vendor, pageable)
                    .map(ChargingStationResponse::from);
        }

        if (city != null && !city.isBlank()) {
            return repository.findByCity(city, pageable)
                    .map(ChargingStationResponse::from);
        }

        if (vendor != null && !vendor.isBlank()) {
            return repository.findByVendor(vendor, pageable)
                    .map(ChargingStationResponse::from);
        }

        return repository.findAll(pageable)
                .map(ChargingStationResponse::from);
    }

    public ChargingStationResponse getStation(Long stationId) {
        return repository.findById(stationId)
                .map(ChargingStationResponse::from)
                .orElseThrow(() -> new NotFoundException("Station not found"));
    }
}
