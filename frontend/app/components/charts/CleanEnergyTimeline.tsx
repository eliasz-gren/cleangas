import { Alert, Card, Spinner } from "react-bootstrap";
import type { PlotParams } from "react-plotly.js";
import type { HourlyCleanPoint } from "../../carbon";
import { useTheme } from "../../root";
import { usePlotComponent } from "./usePlotComponent";

type CleanEnergyTrace = {
	type: "scatter";
	mode: "lines";
	x: string[];
	y: (number | null)[];
	connectgaps: false;
	fill: "tozeroy";
	fillcolor: string;
	line: { color: string; width: number };
	hovertemplate: string;
};

export function CleanEnergyTimeline({
	points,
	loading,
}: {
	points: HourlyCleanPoint[];
	loading: boolean;
}) {
	const Plot = usePlotComponent();
	const { theme } = useTheme();
	const textColor = theme === "dark" ? "#f8f9fa" : "#212529";
	const gridColor = theme === "dark" ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.1)";
	const hasData = points.some((point) => point.percentage !== null);
	const localTimeLabels = points.map((point) => point.time.toLocaleString(undefined, {
		weekday: "short",
		month: "short",
		day: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	}));
	const trace: CleanEnergyTrace = {
		type: "scatter",
		mode: "lines",
		x: localTimeLabels,
		y: points.map((point) => point.percentage),
		connectgaps: false,
		fill: "tozeroy",
		fillcolor: "rgba(25, 135, 84, 0.12)",
		line: { color: "#198754", width: 3 },
		hovertemplate: "%{x}<br>%{y:.1f}% clean<extra></extra>",
	};
	const layout: PlotParams["layout"] = {
		autosize: true,
		height: 420,
		margin: { top: 16, right: 24, bottom: 56, left: 64 },
		showlegend: false,
		hovermode: "x",
		paper_bgcolor: "rgba(0,0,0,0)",
		plot_bgcolor: "rgba(0,0,0,0)",
		font: { family: "Inter, sans-serif", color: textColor },
		xaxis: {
			type: "category",
			title: "Local time",
			tickmode: "array",
			tickvals: localTimeLabels.filter((_, index) => index % 6 === 0),
			color: textColor,
			gridcolor: gridColor,
		},
		yaxis: {
			title: "Clean energy",
			range: [0, 100],
			ticksuffix: "%",
			color: textColor,
			gridcolor: gridColor,
		},
	};

	return (
		<Card>
			<Card.Body>
				<Card.Title>Clean energy by hour</Card.Title>
				<Card.Subtitle>
					Hourly average after the current hour, from biomass, nuclear, hydro,
					wind, and solar
				</Card.Subtitle>
				{loading && !hasData && <Spinner animation="border" role="status" />}
				{!loading && !hasData && (
					<Alert variant="secondary">
						No generation-mix data is available for this three-day window.
					</Alert>
				)}
				{hasData && Plot && (
					<Plot
						data={[trace] as unknown as PlotParams["data"]}
						layout={layout}
						config={{ displayModeBar: false, responsive: true }}
						useResizeHandler
						style={{ width: "100%", height: "min(420px, 90vw)" }}
					/>
				)}
			</Card.Body>
		</Card>
	);
}
