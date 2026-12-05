# CleanGas

CleanGas is a web application for browsing electric vehicle charging stations, checking connector availability, and making reservations. The repository contains a React frontend, a Spring Boot API, and a PostgreSQL database.

## Run locally with Docker

You need Docker Engine or Docker Desktop with the Docker Compose plugin.

1. Clone the repository and open a terminal in its root directory.
2. Create the local environment file:

   ```sh
   cp .env.dev.example .env
   ```

   The example contains development-only database credentials and a local JWT secret. Do not use these values for a public deployment.

3. Build and start the application:

   ```sh
   docker compose up --build -d
   ```

   The first start builds the frontend and backend images and may take a few minutes. Compose starts PostgreSQL first and waits for its health check before starting the API.

4. Open the frontend at [http://localhost:3000](http://localhost:3000).

   The backend API is at [http://localhost:8080/api](http://localhost:8080/api), and Swagger UI is at [http://localhost:8080/swagger-ui/index.html](http://localhost:8080/swagger-ui/index.html).

The development profile seeds a sample account. Sign in with alias `carman` and password `carman`, or register a new account. The sample credentials are for local development only.

## Deployment

For a deployment, copy `.env.example` to `.env` and replace the example database credentials and JWT secret. `CLEANGAS_JWT_SECRET` must be a Base64-encoded secret containing at least 32 bytes. Set `FRONTEND_ORIGIN` to the exact browser origin serving the frontend and `FRONTEND_API_URL` to the browser-accessible API URL ending in `/api`.

The Compose file binds the frontend to `127.0.0.1:3000` and API to `127.0.0.1:8080`. Put a TLS reverse proxy in front of them for public access. Auth cookies are Secure by default outside the development profile. If the frontend and API are on separate sites, configure `COOKIE_SAME_SITE=None` and `COOKIE_PARTITIONED=true`; partitioned cookies require HTTPS.

## Architectural overview

The backend keeps its business logic in Spring services and uses DTOs to pass data between the services and the API. PostgreSQL stores application data, and Flyway manages database schema migrations. Integration tests call the services directly with the same DTOs, checking service behavior and database interactions without going through HTTP. `GlobalExceptionHandler` maps domain-specific exceptions to appropriate HTTP responses. Authentication uses JWTs stored in HTTP-only cookies.

The frontend is built with React and React Router. It uses React-Bootstrap for UI components and `react-plotly.js` to display energy mix data. UI code is organized into reusable components. Vitest and React Testing Library cover key frontend components.
