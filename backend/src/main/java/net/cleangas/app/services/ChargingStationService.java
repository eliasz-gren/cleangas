package net.cleangas.app.services;

import net.cleangas.app.data.ChargingStation;
import net.cleangas.app.data.repository.ChargingStationRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ChargingStationService {

    private final ChargingStationRepository repository;

    public ChargingStationService(ChargingStationRepository repository) {
        this.repository = repository;
    }

    public List<ChargingStation> getAllStations() {
        return repository.findAll();
    }

    public List<ChargingStation> getStationsByCity(String city) {
        return repository.findByCity(city);
    }

    public ChargingStation save(ChargingStation station) {
        return repository.save(station);
    }
}
