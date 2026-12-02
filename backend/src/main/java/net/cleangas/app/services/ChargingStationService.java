
package net.cleangas.app.services;

import net.cleangas.app.data.ChargingStation;
import net.cleangas.app.data.repository.ChargingStationRepository;
import net.cleangas.app.dto.ChargingStationResponse;

import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ChargingStationService {

    private final ChargingStationRepository repository;

    public ChargingStationService(ChargingStationRepository repository) {
        this.repository = repository;
    }

    public List<ChargingStationResponse> getAllStations() {
        return repository.findAll().stream()
                .map(ChargingStationResponse::from)
                .toList();
    }

    public List<ChargingStationResponse> getStationsByCity(String city) {
        return repository.findByCity(city).stream()
                .map(ChargingStationResponse::from)
                .toList();
    }
}
