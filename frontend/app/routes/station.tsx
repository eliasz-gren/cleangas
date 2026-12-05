import { useEffect, useState } from "react";
import { useParams } from "react-router";
import {
	Alert,
	Button,
	Container,
	Nav,
	Navbar,
	Spinner,
	Stack,
} from "react-bootstrap";
import { ReservationModal } from "../components/station/ReservationModal";
import { StationReservationCalendar } from "../components/station/StationReservationCalendar";
import { StationDetails } from "../components/station/StationDetails";
import { StationReservations } from "../components/station/StationReservations";
import { ThemeToggle } from "../components/ThemeToggle";
import { API, readJson, type Page, type Reservation, type Station } from "../lib";

export function meta() {
	return [{ title: "CleanGas · Station details" }];
}

export default function StationPage() {
	const { stationId } = useParams();
	const id = Number(stationId);
	const [station, setStation] = useState<Station | null>(null);
	const [reservations, setReservations] = useState<Page<Reservation> | null>(null);
	const [page, setPage] = useState(0);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [showBooking, setShowBooking] = useState(false);
	const [timeZone, setTimeZone] = useState("");

	useEffect(() => {
		setTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
	}, []);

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
				if (ignore) return;
				setStation(stationPage.content.find((item) => item.id === id) ?? null);
				setReservations(reservationPage);
				setError("");
			})
			.catch((requestError: Error) => {
				if (!ignore) setError(requestError.message);
			})
			.finally(() => {
				if (!ignore) setLoading(false);
			});
		return () => {
			ignore = true;
		};
	}, [id, page]);

	async function cancelReservation(reservationId: number) {
		if (!window.confirm("Cancel this reservation?")) return;
		try {
			await readJson<Reservation>(
				await fetch(`${API}/reservations/${reservationId}/cancel`, {
					method: "PATCH",
				}),
			);
			await loadReservations();
		} catch (requestError) {
			setError((requestError as Error).message);
		}
	}

	return (
		<>
			<Navbar bg="body" expand="lg">
				<Container>
					<Navbar.Brand href="/">CleanGas</Navbar.Brand>
					<Navbar.Toggle aria-controls="station-nav" />
					<Navbar.Collapse id="station-nav">
						<Nav className="ms-auto" as="div">
							<Stack direction="horizontal" gap={3}>
								<ThemeToggle />
								<Navbar.Text>Signed in as <strong>carman</strong></Navbar.Text>
							</Stack>
						</Nav>
					</Navbar.Collapse>
				</Container>
			</Navbar>
			<Container as="main">
				<Stack gap={4}>
					<div>
						<Button href="/" variant="link">All stations</Button>
						{error && <Alert variant="danger">{error}</Alert>}
						{loading && !station && <Spinner animation="border" role="status" aria-label="Loading station" />}
						{!loading && !station && <Alert variant="warning">Station not found.</Alert>}
					</div>
					{station && (
						<>
							<StationDetails station={station} onReserve={() => setShowBooking(true)} />
							<StationReservationCalendar stationId={station.id} />
							<StationReservations
								reservations={reservations}
								page={page}
								totalPages={reservations?.page.totalPages ?? 0}
								loading={loading}
								onPageChange={setPage}
								onCancel={cancelReservation}
							/>
							<ReservationModal
								station={station}
								show={showBooking}
								onHide={() => setShowBooking(false)}
								onReserved={loadReservations}
							/>
							{timeZone && <Alert variant="secondary">All reservation times are shown in your local time zone ({timeZone}).</Alert>}
						</>
					)}
				</Stack>
			</Container>
		</>
	);
}
