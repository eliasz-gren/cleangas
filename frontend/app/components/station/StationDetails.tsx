import { Button, Card, Col, Row } from "react-bootstrap";
import type { Station } from "../../lib";

export function StationDetails({
	station,
	onReserve,
	canReserve,
}: {
	station: Station;
	onReserve: () => void;
	canReserve: boolean;
}) {
	return (
		<>
			<Row className="align-items-center g-3 mb-3">
				<Col>
					<h1 className="h2 mb-2">{station.address}</h1>
					<p>{station.vendor} · {station.city}</p>
				</Col>
				{canReserve && (
					<Col xs={12} sm="auto" className="d-grid d-sm-block">
						<Button variant="success" onClick={onReserve}>Reserve this station</Button>
					</Col>
				)}
			</Row>
			<Row className="g-3">
				<Col sm={6} lg={3}>
					<DetailCard label="Charging power" value={`${station.power} kW`} />
				</Col>
				<Col sm={6} lg={3}>
					<DetailCard label="Connectors" value={`${station.connectorAmount} · ${station.connectorType}`} />
				</Col>
				<Col sm={6} lg={3}>
					<DetailCard label="Price" value={`${Number(station.pricePerKwh).toFixed(2)} / kWh`} />
				</Col>
				<Col sm={6} lg={3}>
					<DetailCard label="Coordinates" value={`${Number(station.latitude).toFixed(4)}, ${Number(station.longitude).toFixed(4)}`} />
				</Col>
			</Row>
		</>
	);
}

function DetailCard({ label, value }: { label: string; value: string }) {
	return (
		<Card>
			<Card.Body>
				<Card.Subtitle>{label}</Card.Subtitle>
				<Card.Title>{value}</Card.Title>
			</Card.Body>
		</Card>
	);
}
