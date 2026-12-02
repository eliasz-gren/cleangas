package net.cleangas.app.data;

import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;

@Entity
@Table(name="stations")
public class ChargingStation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Getter
    private Long id;

    @DecimalMin("-180.0")
    @DecimalMax("180.0")
    @Column(precision = 10, scale = 8)
    @Getter
    private BigDecimal longitude;

    @DecimalMin("-90.0")
    @DecimalMax("90.0")
    @Column(precision = 10, scale = 8)
    @Getter
    private BigDecimal latitude;

    @NotBlank
    @Column(nullable = false)
    @Getter
    private String address;

    @NotBlank
    @Column(nullable = false)
    @Getter
    private String city;

    @NotBlank
    @Column(nullable = false)
    @Getter
    private String vendor;

    @Column(nullable = false)
    @DecimalMin("1")
    @Getter
    private int power;

    @Column(name = "connector_amount", nullable = false)
    @DecimalMin("1")
    @Getter
    private int connectorAmount;

    @NotBlank
    @Column(name = "connector_type", nullable = false)
    @Getter
    private String connectorType;

    @Column(name = "price_per_kwh", precision = 19, scale = 4)
    @Getter
    private BigDecimal pricePerKwh;

    protected ChargingStation() {

    }

    @Builder
    public ChargingStation(Long id, BigDecimal longitude, BigDecimal latitude, String address,
                           String city, String vendor, int power, int connectorAmount, String connectorType,
                           BigDecimal pricePerKwh) {
        this.id = id;
        this.longitude = longitude;
        this.latitude = latitude;
        this.address = address;
        this.city = city;
        this.vendor = vendor;
        this.power = power;
        this.connectorAmount = connectorAmount;
        this.connectorType = connectorType;
        this.pricePerKwh = pricePerKwh;
    }
}
