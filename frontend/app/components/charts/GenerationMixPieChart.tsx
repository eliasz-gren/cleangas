import { useMemo } from "react";
import { Alert, Badge, Card, Spinner } from "react-bootstrap";
import type { PlotParams } from "react-plotly.js";
import type { AverageMix } from "../../carbon";
import { useTheme } from "../../root";
import { usePlotComponent } from "./usePlotComponent";

type PieTrace = {
	type: "pie";
	labels: string[];
	values: number[];
	hole: number;
	sort: boolean;
	textinfo: "label+percent";
	textposition: "inside";
	insidetextorientation: "horizontal";
	textfont: { size: number; color: string };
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

export function GenerationMixPieChart({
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
	const { theme } = useTheme();
	const textColor = theme === "dark" ? "#f8f9fa" : "#212529";
	const entries = useMemo(
		() => Object.entries(mix?.values ?? {}).sort((a, b) => b[1] - a[1]),
		[mix],
	);
	const pie: PieTrace = {
		type: "pie",
		labels: entries.map(([fuel]) => fuel.charAt(0).toUpperCase() + fuel.slice(1)),
		values: entries.map(([, value]) => Number(value.toFixed(2))),
		hole: 0.15,
		sort: false,
		textinfo: "label+percent",
		textposition: "inside",
		insidetextorientation: "horizontal",
		textfont: { size: 13, color: textColor },
		marker: {
			colors: entries.map(([fuel]) => FUEL_COLORS[fuel.toLowerCase()] ?? "#adb5bd"),
		},
	};
	const layout: PlotParams["layout"] = {
		autosize: true,
		height: 420,
		margin: { top: 8, right: 8, bottom: 8, left: 8 },
		showlegend: false,
		paper_bgcolor: "rgba(0,0,0,0)",
		font: { family: "Inter, sans-serif", color: textColor },
	};

	return (
		<Card style={{ height: "100%" }}>
			<Card.Body>
				<Card.Title>{title}</Card.Title>
				{dateLabel && <Card.Subtitle>{dateLabel}</Card.Subtitle>}
				{mix && <Badge bg="success">{mix.cleanPercentage.toFixed(1)}% clean</Badge>}
				{loading && !mix && <Spinner animation="border" role="status" />}
				{!loading && !mix && (
					<Alert variant="secondary">No generation-mix data covers this time window.</Alert>
				)}
				{mix && Plot && (
					<Plot
						data={[pie] as unknown as PlotParams["data"]}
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
