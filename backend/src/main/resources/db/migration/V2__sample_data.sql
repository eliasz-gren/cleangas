
INSERT INTO users (email, alias)
VALUES ('carman@example.com', 'carman');

-- Five charging stations
INSERT INTO stations
    (longitude, latitude, address, city, vendor, power,
     connector_amount, connector_type, price_per_kwh)
VALUES
    (-0.1419, 51.5152, '100 Oxford Street', 'London',
     'CleanGas', 150, 3, 'CCS', 3.7000),

    (-2.2426, 53.4779, '1 Piccadilly', 'Manchester',
     'GreenVolts', 100, 4, 'CCS', 3.5000),

    (-1.8990, 52.4778, '1 New Street', 'Birmingham',
     'CleanGas', 50, 1, 'CCS', 3.3000),

    (-2.5817, 51.4490, '1 Temple Quay', 'Bristol',
     'GreenVolts', 150, 6, 'CCS', 3.8000),

    (-1.5438, 53.7974, '1 Briggate', 'Leeds',
     'CleanGas', 100, 3, 'CCS', 3.4000);

INSERT INTO reservations
    (user_id, station_id, start_time, end_time, status)
VALUES (
    (SELECT id FROM users WHERE email = 'carman@example.com'),
    (SELECT id FROM stations
     WHERE address = '100 Oxford Street' AND city = 'London'),
    TIMESTAMPTZ '2027-05-15 10:00:00 Europe/London',
    TIMESTAMPTZ '2027-05-15 13:00:00 Europe/London',
    'CONFIRMED'
);
