
INSERT INTO users (email, alias)
VALUES ('carman@example.com', 'carman');

-- Five charging stations
INSERT INTO stations
    (longitude, latitude, address, city, vendor, power,
     connector_amount, connector_type, price_per_kwh)
VALUES
    (17.0610, 51.1100, 'Plac Grunwaldzki 22', 'Wroclaw',
     'CleanGas', 150, 3, 'CCS', 3.7000),

    (17.0250, 51.0870, 'Powstancow Slaskich 95', 'Wroclaw',
     'GreenVolts', 100, 4, 'CCS', 3.5000),

    (16.9900, 51.1160, 'Legnicka 58', 'Wroclaw',
     'CleanGas', 50, 1, 'CCS', 3.3000),

    (17.0350, 51.0980, 'Sucha 1', 'Wroclaw',
     'GreenVolts', 150, 6, 'CCS', 3.8000),

    (18.6466, 54.3520, 'Dluga 1', 'Gdansk',
     'CleanGas', 100, 3, 'CCS', 3.4000);

INSERT INTO reservations
    (user_id, station_id, start_time, end_time, status)
VALUES (
    (SELECT id FROM users WHERE email = 'carman@example.com'),
    (SELECT id FROM stations
     WHERE address = 'Plac Grunwaldzki 22' AND city = 'Wroclaw'),
    TIMESTAMPTZ '2027-05-15 10:00:00 Europe/Warsaw',
    TIMESTAMPTZ '2027-05-15 13:00:00 Europe/Warsaw',
    'CONFIRMED'
);
