import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
	index("routes/home.tsx"),
	route("stations/:stationId", "routes/station.tsx"),
] satisfies RouteConfig;
