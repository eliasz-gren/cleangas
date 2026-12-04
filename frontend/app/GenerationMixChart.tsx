import { useEffect, useMemo, useState, type ComponentType } from "react";
import { Alert, Badge, Card, Spinner } from "react-bootstrap";
import type { PlotParams } from "react-plotly.js";
import type { AverageMix, HourlyCleanPoint } from "./carbon";

// load plotly in the browser to avoid server-side rendering errors
function usePlotComponent() {
	const [Plot, setPlot] = useState<ComponentType<PlotParams> | null>(null);

	useEffect(() => {
		let active = true;
		import("react-plotly.js").then((module) => {
			if (active) setPlot(() => module.default);
		});
		return () => {
			active = false;
		};
	}, []);

	return Plot;
}

type PieTrace = {
	type: "pie";
	labels: string[];
	values: number[];
	hole: number;
	sort: boolean;
	textinfo: "label+percent";
	textposition: "inside";
	insidetextorientation: "horizontal";
	textfont: { size: number };
	marker: { colors: string[] };
};

const FUEL_COLORS: Record<string, string> = {
	biomass: "#70ad47",
	nuclear: "#8b78c6",
	hydro: "#4a9bd8",
	wind: "#2e9d72",
	solar: "#e8b83f",
	gas: "#e67e50",
	coal: "#5c6873",
	imports: "#8795a1",
	other: "#b0a89f",
};

export function GenerationMixChart({
	title,
	mix,
	loading,
	dateLabel,
}: {
	title: string;
	mix: AverageMix | null;
	loading: boolean;
	dateLabel?: string;
}) {
	const Plot = usePlotComponent();

	const entries = useMemo(
		() => Object.entries(mix?.values ?? {}).sort((a, b) => b[1] - a[1]),
		[mix],
	);
	const pie: PieTrace = {
		type: "pie",
		labels: entries.map(
			([fuel]) => fuel.charAt(0).toUpperCase() + fuel.slice(1),
		),
		values: entries.map(([, value]) => Number(value.toFixed(2))),
		hole: 0.15,
		sort: false,
		textinfo: "label+percent",
		textposition: "inside",
		insidetextorientation: "horizontal",
		textfont: { size: 13 },
		marker: {
			colors: entries.map(
				([fuel]) => FUEL_COLORS[fuel.toLowerCase()] ?? "#adb5bd",
			),
		},
	};
	const layout: PlotParams["layout"] = {
		autosize: true,
		height: 500,
		margin: { top: 8, right: 8, bottom: 8, left: 8 },
		showlegend: false,
		paper_bgcolor: "rgba(0,0,0,0)",
		font: { family: "Inter, sans-serif", color: "#212529" },
	};

	return (
		<Card style={{ height: "100%" }}>
			<Card.Body>
				<Card.Title>{title}</Card.Title>
				{dateLabel && <Card.Subtitle>{dateLabel}</Card.Subtitle>}
				{mix && (
					<Badge bg="success">{mix.cleanPercentage.toFixed(1)}% clean</Badge>
				)}
				{loading && !mix && <Spinner animation="border" role="status" />}
				{!loading && !mix && (
					<Alert variant="secondary">
						No generation-mix data covers this time window.
					</Alert>
				)}
				{mix && Plot && (
					<Plot
						data={[pie] as unknown as PlotParams["data"]}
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
					Hourly average across today and the next two days, from biomass, nuclear, hydro, wind, and solar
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
