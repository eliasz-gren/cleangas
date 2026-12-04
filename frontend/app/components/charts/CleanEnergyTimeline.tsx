import { Alert, Card, Spinner } from "react-bootstrap";
import type { PlotParams } from "react-plotly.js";
import type { HourlyCleanPoint } from "../../carbon";
import { usePlotComponent } from "./usePlotComponent";

type CleanEnergyTrace = {
	type: "scatter";
	mode: "lines";
	x: Date[];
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
	const hasData = points.some((point) => point.percentage !== null);
	const trace: CleanEnergyTrace = {
		type: "scatter",
		mode: "lines",
		x: points.map((point) => point.time),
		y: points.map((point) => point.percentage),
		connectgaps: false,
		fill: "tozeroy",
		fillcolor: "rgba(25, 135, 84, 0.12)",
		line: { color: "#198754", width: 3 },
		hovertemplate: "%{x|%a, %b %d %H:%M}<br>%{y:.1f}% clean<extra></extra>",
	};
	const layout: PlotParams["layout"] = {
		autosize: true,
		height: 500,
		margin: { top: 16, right: 24, bottom: 56, left: 64 },
		showlegend: false,
		hovermode: "x",
		paper_bgcolor: "rgba(0,0,0,0)",
		font: { family: "Inter, sans-serif", color: "#212529" },
		xaxis: {
			type: "date",
			title: "Local time",
			tickformat: "%a %H:%M",
			dtick: 6 * 60 * 60 * 1000,
		},
		yaxis: { title: "Clean energy", range: [0, 100], ticksuffix: "%" },
	};

	return (
		<Card>
			<Card.Body>
				<Card.Title>Clean energy by hour</Card.Title>
				<Card.Subtitle>
					Hourly average across today and the next two days, from biomass, nuclear,
					hydro, wind, and solar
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
						style={{ width: "100%", height: "500px" }}
					/>
				)}
			</Card.Body>
		</Card>
	);
}
