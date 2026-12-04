import { Alert, Col, Row } from "react-bootstrap";
import { CleanEnergyTimeline } from "../charts/CleanEnergyTimeline";
import { GenerationMixPieChart } from "../charts/GenerationMixPieChart";
import type { AverageMix, HourlyCleanPoint } from "../../carbon";

export function GenerationMixPanel({
	greenestWindow,
	selectedMix,
	selectedStart,
	selectedEnd,
	hourlyPoints,
	loading,
	error,
}: {
	greenestWindow: AverageMix | null;
	selectedMix: AverageMix | null;
	selectedStart: string | null;
	selectedEnd: string | null;
	hourlyPoints: HourlyCleanPoint[];
	loading: boolean;
	error: string;
}) {
	return (
		<>
			{error && <Alert variant="warning">{error}</Alert>}
			<Alert variant="light">
				Generation mix charts use Great Britain grid data. Percentages are averaged across the selected reservation hours.
			</Alert>
			<Row>
				<Col md={6}>
					<GenerationMixPieChart
						title="Cleanest available mix"
						mix={greenestWindow}
						loading={loading}
						dateLabel={greenestWindow ? new Date(greenestWindow.from).toLocaleString() : undefined}
					/>
				</Col>
				<Col md={6}>
					<GenerationMixPieChart
						title="Selected reservation mix"
						mix={selectedMix}
						loading={loading}
						dateLabel={selectedStart && selectedEnd ? `${new Date(selectedStart).toLocaleString()} – ${new Date(selectedEnd).toLocaleTimeString()}` : undefined}
					/>
				</Col>
			</Row>
			<Row>
				<Col>
					<CleanEnergyTimeline points={hourlyPoints} loading={loading} />
				</Col>
			</Row>
		</>
	);
}
