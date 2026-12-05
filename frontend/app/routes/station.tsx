import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import {
	Alert,
	Button,
	Container,
	Spinner,
	Stack,
} from "react-bootstrap";
import { ReservationModal } from "../components/station/ReservationModal";
import { StationReservationCalendar } from "../components/station/StationReservationCalendar";
import { StationDetails } from "../components/station/StationDetails";
import { StationReservations } from "../components/station/StationReservations";
import { AppNavbar } from "../components/AppNavbar";
import { useAuth } from "../auth";
import { API, apiFetch, readJson, type Page, type Reservation, type Station } from "../lib";

const RESERVATIONS_PAGE_SIZE = 10;

async function fetchReservations(stationId: number, page: number) {
	const params = new URLSearchParams({
		page: String(page),
		size: String(RESERVATIONS_PAGE_SIZE),
		sort: "startTime,asc",
	});
	return readJson<Page<Reservation>>(
		await apiFetch(`${API}/reservations/station/${stationId}?${params}`),
	);
}

export function meta() {
	return [{ title: "CleanGas · Station details" }];
}

export default function StationPage() {
	const { stationId } = useParams();
	const { user, loading: authLoading } = useAuth();
	const id = Number(stationId);
	const [station, setStation] = useState<Station | null>(null);
	const [reservations, setReservations] = useState<Page<Reservation> | null>(null);
	const [page, setPage] = useState(0);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [showBooking, setShowBooking] = useState(false);
	const [calendarRefreshKey, setCalendarRefreshKey] = useState(0);
	const [timeZone, setTimeZone] = useState("");

	useEffect(() => {
		setTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
	}, []);

	async function loadReservations() {
		const data = await fetchReservations(id, page);
		setReservations(data);
	}

	async function handleReservationCreated() {
		await loadReservations();
		setCalendarRefreshKey((key) => key + 1);
	}

	useEffect(() => {
		setPage(0);
	}, [id]);

	useEffect(() => {
		let ignore = false;
		setLoading(true);
		Promise.all([
			apiFetch(`${API}/stations/${id}`).then(readJson<Station>),
			user && !authLoading ? fetchReservations(id, page) : Promise.resolve(null),
		])
			.then(([stationData, reservationPage]) => {
				if (ignore) return;
				setStation(stationData);
				setReservations(reservationPage);
				if (reservationPage && page >= reservationPage.page.totalPages) {
					setPage(Math.max(0, reservationPage.page.totalPages - 1));
				}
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
	}, [id, page, user, authLoading]);

	async function cancelReservation(reservationId: number) {
		if (!window.confirm("Cancel this reservation?")) return;
		try {
			await readJson<Reservation>(
				await apiFetch(`${API}/reservations/${reservationId}/cancel`, {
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
			<AppNavbar id="station-nav" />
			<Container as="main" className="py-3">
				<Stack gap={4}>
					<div>
						<Button href="/" variant="link">All stations</Button>
						{error && <Alert variant="danger">{error}</Alert>}
						{loading && !station && <Spinner animation="border" role="status" aria-label="Loading station" />}
						{!loading && !station && <Alert variant="warning">Station not found.</Alert>}
					</div>
					{station && (
						<>
							<StationDetails
								station={station}
								canReserve={Boolean(user)}
								onReserve={() => setShowBooking(true)}
							/>
							{authLoading ? (
								<Spinner animation="border" role="status" aria-label="Checking sign-in" />
							) : user ? (
								<>
									<StationReservationCalendar stationId={station.id} refreshKey={calendarRefreshKey} />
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
										onReserved={handleReservationCreated}
									/>
									{timeZone && (
										<Alert variant="secondary">
											All reservation times are shown in your local time zone ({timeZone}).
										</Alert>
									)}
								</>
							) : (
								<Alert variant="info">
									<Link to="/login">Sign in</Link> to view reservations and reserve this station.
								</Alert>
							)}
						</>
					)}
				</Stack>
			</Container>
		</>
	);
}
