import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router";
import {
	Alert,
	Badge,
	Button,
	Card,
	Col,
	Container,
	Form,
	Modal,
	Nav,
	Navbar,
	Pagination,
	Row,
	Spinner,
	Stack,
	Table,
} from "react-bootstrap";
import {
	CleanEnergyTimeline,
	GenerationMixChart,
} from "../GenerationMixChart";
import {
	averageMixForRange,
	carbonPathTime,
	CARBON_API,
	findGreenestWindow,
	hourlyCleanPercentages,
	localDateValue,
	localDay,
	localTimeValue,
	type AverageMix,
	type GenerationPeriod,
} from "../carbon";
import {
	API,
	formatDate,
	readJson,
	type Page,
	type Reservation,
	type Station,
} from "../lib";

const USER_ID = 1; // The sample data seeds carman as the first user.

export function meta() {
	return [{ title: "CleanGas · Station details" }];
}

export default function StationPage() {
	const { stationId } = useParams();
	const id = Number(stationId);
	const [station, setStation] = useState<Station | null>(null);
	const [reservations, setReservations] = useState<Page<Reservation> | null>(
		null,
	);
	const [page, setPage] = useState(0);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [showBooking, setShowBooking] = useState(false);
	const [date, setDate] = useState("");
	const [startHour, setStartHour] = useState("09:00");
	const [hours, setHours] = useState("1");
	const [availability, setAvailability] = useState<boolean | null>(null);
	const [checking, setChecking] = useState(false);
	const [saving, setSaving] = useState(false);
	const [bookingError, setBookingError] = useState("");
	const [generationPeriods, setGenerationPeriods] = useState<GenerationPeriod[]>([]);
	const [generationLoading, setGenerationLoading] = useState(false);
	const [generationError, setGenerationError] = useState("");
	const [generationRange, setGenerationRange] = useState<{
		from: Date;
		to: Date;
	} | null>(null);

	async function loadReservations() {
		const params = new URLSearchParams({
			page: String(page),
			size: "8",
			sort: "startTime,asc",
		});
		const data = await readJson<Page<Reservation>>(
			await fetch(`${API}/reservations/station/${id}?${params}`),
		);
		setReservations(data);
	}

	useEffect(() => {
		let ignore = false;
		setLoading(true);
		Promise.all([
			fetch(`${API}/stations?page=0&size=1000&sort=id,asc`).then(
				readJson<Page<Station>>,
			),
			(async () => {
				const params = new URLSearchParams({
					page: String(page),
					size: "8",
					sort: "startTime,asc",
				});
				return readJson<Page<Reservation>>(
					await fetch(`${API}/reservations/station/${id}?${params}`),
				);
			})(),
		])
			.then(([stationPage, reservationPage]) => {
				if (!ignore) {
					setStation(
						stationPage.content.find((item) => item.id === id) ?? null,
					);
					setReservations(reservationPage);
					setError("");
				}
			})
			.catch((e: Error) => {
				if (!ignore) setError(e.message);
			})
			.finally(() => {
				if (!ignore) setLoading(false);
			});
		return () => {
			ignore = true;
		};
	}, [id, page]);

	const interval = useMemo(() => {
		if (!date || !startHour || !hours) return null;
		const start = new Date(`${date}T${startHour}`);
		const end = new Date(start.getTime() + Number(hours) * 60 * 60 * 1000);
		return { startTime: start.toISOString(), endTime: end.toISOString() };
	}, [date, startHour, hours]);

	useEffect(() => {
		if (!showBooking || !generationRange) return;
		let ignore = false;
		setGenerationLoading(true);
		setGenerationError("");
		const from = carbonPathTime(generationRange.from);
		const to = carbonPathTime(generationRange.to);
		fetch(`${CARBON_API}/generation/${from}/${to}`)
			.then(async (response) => {
				if (!response.ok) {
					const body = await response.json().catch(() => null);
					throw new Error(body?.error?.message ?? "Could not load generation mix data.");
				}
				return response.json() as Promise<{ data: GenerationPeriod[] }>;
			})
			.then((body) => {
				if (!ignore) setGenerationPeriods(body.data ?? []);
			})
			.catch((e: Error) => {
				if (!ignore) setGenerationError(e.message);
			})
			.finally(() => {
				if (!ignore) setGenerationLoading(false);
			});
		return () => {
			ignore = true;
		};
	}, [showBooking, generationRange]);

	const greenestWindow = useMemo(
		() => findGreenestWindow(generationPeriods, Number(hours)),
		[generationPeriods, hours],
	);
	const selectedMix: AverageMix | null = useMemo(() => {
		if (!interval) return null;
		return averageMixForRange(
			generationPeriods,
			Date.parse(interval.startTime),
			Date.parse(interval.endTime),
		);
	}, [generationPeriods, interval]);
	const hourlyCleanPoints = useMemo(
		() =>
			generationRange
				? hourlyCleanPercentages(
						generationPeriods,
						generationRange.from,
						generationRange.to,
					)
				: [],
		[generationPeriods, generationRange],
	);

	function openBooking() {
		setDate("");
		setStartHour("09:00");
		setHours("1");
		setAvailability(null);
		setBookingError("");
		setGenerationPeriods([]);
		setGenerationRange({ from: localDay(), to: localDay(3) });
		setShowBooking(true);
	}

	function chooseGreenestWindow() {
		if (!greenestWindow) return;
		const start = new Date(greenestWindow.from);
		setDate(localDateValue(start));
		setStartHour(localTimeValue(start));
		setAvailability(null);
		setBookingError("");
	}

	async function checkAvailability() {
		if (!interval) return;
		setChecking(true);
		setAvailability(null);
		setBookingError("");
		try {
			const params = new URLSearchParams({
				stationId: String(id),
				...interval,
			});
			setAvailability(
				await readJson<boolean>(
					await fetch(`${API}/reservations/availability?${params}`),
				),
			);
		} catch (e) {
			setBookingError((e as Error).message);
		} finally {
			setChecking(false);
		}
	}

	async function reserve() {
		if (!interval) return;
		setSaving(true);
		setBookingError("");
		try {
			await readJson<Reservation>(
				await fetch(`${API}/reservations`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ userId: USER_ID, stationId: id, ...interval }),
				}),
			);
			setShowBooking(false);
			await loadReservations();
		} catch (e) {
			setBookingError((e as Error).message);
			setAvailability(null);
		} finally {
			setSaving(false);
		}
	}

	async function cancelReservation(reservationId: number) {
		if (!window.confirm("Cancel this reservation?")) return;
		try {
			await readJson<Reservation>(
				await fetch(`${API}/reservations/${reservationId}/cancel`, {
					method: "PATCH",
				}),
			);
			await loadReservations();
		} catch (e) {
			setError((e as Error).message);
		}
	}

	const today = localDateValue(localDay());
	const lastAvailableDate = localDateValue(localDay(2));
	return (
		<>
			<Navbar bg="light" expand="lg">
				<Container>
					<Navbar.Brand href="/">
						CleanGas
					</Navbar.Brand>
					<Navbar.Toggle aria-controls="station-nav" />
					<Navbar.Collapse id="station-nav">
						<Nav className="ms-auto">
							<Navbar.Text>
								Signed in as <strong>carman</strong>
							</Navbar.Text>
						</Nav>
					</Navbar.Collapse>
				</Container>
			</Navbar>
			<Container as="main">
				<Stack gap={4}>
					<div>
						<Button href="/" variant="link">
							All stations
						</Button>
						{error && <Alert variant="danger">{error}</Alert>}
						{loading && !station && (
							<Spinner
								animation="border"
								role="status"
								aria-label="Loading station"
							/>
						)}
						{!loading && !station && (
							<Alert variant="warning">Station not found.</Alert>
						)}
						{station && (
							<Row className="align-items-center">
								<Col>
									<h1>{station.address}</h1>
									<p>
										{station.vendor} · {station.city}
									</p>
								</Col>
								<Col className="text-end">
									<Button variant="success" onClick={openBooking}>
										Reserve this station
									</Button>
								</Col>
							</Row>
						)}
					</div>
					{station && (
						<>
							<Row>
								<Col sm={6} lg={3}>
									<Card>
										<Card.Body>
											<Card.Subtitle>Charging power</Card.Subtitle>
											<Card.Title>{station.power} kW</Card.Title>
										</Card.Body>
									</Card>
								</Col>
								<Col sm={6} lg={3}>
									<Card>
										<Card.Body>
											<Card.Subtitle>Connectors</Card.Subtitle>
											<Card.Title>
												{station.connectorAmount} · {station.connectorType}
											</Card.Title>
										</Card.Body>
									</Card>
								</Col>
								<Col sm={6} lg={3}>
									<Card>
										<Card.Body>
											<Card.Subtitle>Price</Card.Subtitle>
											<Card.Title>
												{Number(station.pricePerKwh).toFixed(2)} / kWh
											</Card.Title>
										</Card.Body>
									</Card>
								</Col>
								<Col sm={6} lg={3}>
									<Card>
										<Card.Body>
											<Card.Subtitle>Coordinates</Card.Subtitle>
											<Card.Title>
												{Number(station.latitude).toFixed(4)},{" "}
												{Number(station.longitude).toFixed(4)}
											</Card.Title>
										</Card.Body>
									</Card>
								</Col>
							</Row>
							<Card>
								<Card.Header>
									<Stack direction="horizontal" gap={2}>
										<strong>Reservations</strong>
										<Badge bg="secondary">
											{reservations?.totalElements ?? 0}
										</Badge>
									</Stack>
								</Card.Header>
								<Table responsive hover>
									<thead>
										<tr>
											<th>Reservation</th>
											<th>Start</th>
											<th>End</th>
											<th>Status</th>
											<th> </th>
										</tr>
									</thead>
									<tbody>
										{reservations?.content.map((reservation) => (
											<tr key={reservation.id}>
												<td>#{reservation.id}</td>
												<td>{formatDate(reservation.startTime)}</td>
												<td>{formatDate(reservation.endTime)}</td>
												<td>
													<Badge
														bg={
															reservation.status === "CONFIRMED"
																? "success"
																: "secondary"
														}
													>
														{reservation.status.toLowerCase()}
													</Badge>
												</td>
												<td>
													{reservation.status === "CONFIRMED" && (
														<Button
															size="sm"
															variant="outline-danger"
															onClick={() => cancelReservation(reservation.id)}
														>
															Cancel
														</Button>
													)}
												</td>
											</tr>
										))}
										{!loading && reservations?.content.length === 0 && (
											<tr>
												<td colSpan={5}>There are no reservations yet.</td>
											</tr>
										)}
									</tbody>
								</Table>
								<Card.Footer>
									<Stack direction="horizontal" gap={3}>
										<span>
											Showing {reservations?.content.length ?? 0} of{" "}
											{reservations?.totalElements ?? 0}
										</span>
										{reservations && reservations.totalPages > 1 && (
											<Pagination>
												<Pagination.Prev
													disabled={page === 0 || loading}
													onClick={() => setPage(page - 1)}
												/>
												{Array.from(
													{ length: reservations.totalPages },
													(_, index) => (
														<Pagination.Item
															key={index}
															active={page === index}
															onClick={() => setPage(index)}
														>
															{index + 1}
														</Pagination.Item>
													),
												)}
												<Pagination.Next
													disabled={
														page + 1 >= reservations.totalPages || loading
													}
													onClick={() => setPage(page + 1)}
												/>
											</Pagination>
										)}
									</Stack>
								</Card.Footer>
							</Card>
						</>
					)}
				</Stack>
			</Container>

			<Modal
				show={showBooking}
				onHide={() => setShowBooking(false)}
				centered
				scrollable
				size="xl"
			>
				<Modal.Header closeButton>
					<Modal.Title>Reserve a connector</Modal.Title>
				</Modal.Header>
				<Modal.Body>
					{station && (
						<p>
							{station.address}, {station.city} · {station.connectorType}
						</p>
					)}
					<Stack gap={3}>
					<Form>
						<Form.Group controlId="booking-date">
							<Form.Label>Choose a date</Form.Label>
							<Form.Control
								type="date"
								min={today}
								max={lastAvailableDate}
								value={date}
								onChange={(e) => {
									setDate(e.target.value);
									setAvailability(null);
								}}
							/>
						</Form.Group>
						<Row>
							<Form.Group as={Col} xs={6} controlId="booking-start">
								<Form.Label>Start time</Form.Label>
								<Form.Control
									type="time"
									value={startHour}
									onChange={(e) => {
										setStartHour(e.target.value);
										setAvailability(null);
									}}
								/>
							</Form.Group>
							<Form.Group as={Col} xs={6} controlId="booking-duration">
								<Form.Label>Duration</Form.Label>
								<Form.Select
									value={hours}
									onChange={(e) => {
										setHours(e.target.value);
										setAvailability(null);
									}}
								>
									{Array.from({ length: 12 }, (_, i) => (
										<option key={i + 1} value={i + 1}>
											{i + 1} hour{i ? "s" : ""}
										</option>
									))}
								</Form.Select>
							</Form.Group>
						</Row>
					</Form>
					{bookingError && <Alert variant="danger">{bookingError}</Alert>}
					{availability === true && (
						<Alert variant="success">
							<Alert.Heading>Available</Alert.Heading>
							<p>A connector is available for this time. You can confirm your reservation.</p>
						</Alert>
					)}
					{availability === false && (
						<Alert variant="warning">
							<Alert.Heading>Fully booked</Alert.Heading>
							<p>This station is fully booked for that time. Try another time.</p>
						</Alert>
					)}
					{generationError && <Alert variant="warning">{generationError}</Alert>}
					<Alert variant="light">
						Generation mix charts use Great Britain grid data. Percentages are averaged across the selected reservation hours.
					</Alert>
					<Row>
						<Col md={6}>
							<GenerationMixChart
								title="Cleanest available mix"
								mix={greenestWindow}
								loading={generationLoading}
								dateLabel={greenestWindow ? new Date(greenestWindow.from).toLocaleString() : undefined}
							/>
						</Col>
						<Col md={6}>
							<GenerationMixChart
								title="Selected reservation mix"
								mix={selectedMix}
								loading={generationLoading}
								dateLabel={interval ? `${new Date(interval.startTime).toLocaleString()} – ${new Date(interval.endTime).toLocaleTimeString()}` : undefined}
							/>
						</Col>
					</Row>
					<Row>
						<Col>
							<CleanEnergyTimeline
								points={hourlyCleanPoints}
								loading={generationLoading}
							/>
						</Col>
					</Row>
					</Stack>
				</Modal.Body>
				<Modal.Footer>
					<Button variant="secondary" onClick={() => setShowBooking(false)}>
						Close
					</Button>
					<Button
						variant="outline-success"
						disabled={!greenestWindow || generationLoading}
						onClick={chooseGreenestWindow}
					>
						Use greenest time
					</Button>
					<Button
						variant="outline-success"
						disabled={!date || checking || saving}
						onClick={checkAvailability}
					>
						{checking ? (
							<>
								<Spinner size="sm" /> Checking
							</>
						) : (
							"Check availability"
						)}
					</Button>
					<Button
						variant="success"
						disabled={availability !== true || saving}
						onClick={reserve}
					>
						{saving ? "Reserving…" : "Confirm reservation"}
					</Button>
				</Modal.Footer>
			</Modal>
		</>
	);
}
