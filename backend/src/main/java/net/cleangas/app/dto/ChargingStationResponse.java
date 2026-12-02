
package net.cleangas.app.dto;

import net.cleangas.app.data.ChargingStation;
import java.math.BigDecimal;

public record ChargingStationResponse(
        Long id,
        BigDecimal longitude,
        BigDecimal latitude,
        String address,
        String city,
        String vendor,
        int power,
        int connectorAmount,
        String connectorType,
        BigDecimal pricePerKwh
) {
    public static ChargingStationResponse from(ChargingStation station) {
        return new ChargingStationResponse(
                station.getId(),
                station.getLongitude(),
                station.getLatitude(),
                station.getAddress(),
                station.getCity(),
                station.getVendor(),
                station.getPower(),
                station.getConnectorAmount(),
                station.getConnectorType(),
                station.getPricePerKwh()
        );
    }
}
