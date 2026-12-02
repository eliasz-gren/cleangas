package net.cleangas.app.data;

import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import lombok.Builder;

import java.math.BigDecimal;

@Entity
@Table(name="stations")
public class ChargingStation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @DecimalMin("-180.0")
    @DecimalMax("180.0")
    @Column(precision = 10, scale = 8)
    private BigDecimal longitude;

    @DecimalMin("-90.0")
    @DecimalMax("90.0")
    @Column(precision = 10, scale = 8)
    private BigDecimal latitude;

    @NotBlank
    @Column(nullable = false)
    private String address;

    @NotBlank
    @Column(nullable = false)
    private String city;

    @NotBlank
    @Column(nullable = false)
    private String vendor;

    @Column(nullable = false)
    @DecimalMin("1")
    private int power;

    @Column(nullable = false)
    @DecimalMin("1")
    private int connector_amount;

    @NotBlank
    @Column(nullable = false)
    private String connector_type;

    @Column(precision = 19, scale = 4)
    private BigDecimal price_per_kwh;

    protected ChargingStation(){

    }

    @Builder
    public ChargingStation(Long id, BigDecimal longitude, BigDecimal latitude, String address, String city, String vendor, int power, int connector_amount, String connector_type, BigDecimal price_per_kwh) {
        this.id = id;
        this.longitude = longitude;
        this.latitude = latitude;
        this.address = address;
        this.city = city;
        this.vendor = vendor;
        this.power = power;
        this.connector_amount = connector_amount;
        this.connector_type = connector_type;
        this.price_per_kwh = price_per_kwh;
    }
}
