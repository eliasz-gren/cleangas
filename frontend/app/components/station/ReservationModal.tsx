import { useEffect, useMemo, useState } from "react";
import { Alert, Button, Modal, Spinner, Stack } from "react-bootstrap";
import { localDateValue, localDay, localTimeValue } from "../../carbon";
import { API, readJson, type Reservation, type Station } from "../../lib";
import { GenerationMixPanel } from "./GenerationMixPanel";
import { ReservationFields } from "./ReservationFields";
import { useGenerationMixForecast } from "./useGenerationMixForecast";

const USER_ID = 1; // the sample data seeds carman as the first user

type ReservationModalProps = {
	station: Station;
	show: boolean;
	onHide: () => void;
	onReserved: () => Promise<void>;
};

export function ReservationModal({
	station,
	show,
	onHide,
	onReserved,
}: ReservationModalProps) {
	const [date, setDate] = useState("");
	const [startTime, setStartTime] = useState("09:00");
	const [hours, setHours] = useState("1");
	const [availability, setAvailability] = useState<boolean | null>(null);
	const [checking, setChecking] = useState(false);
	const [saving, setSaving] = useState(false);
	const [bookingError, setBookingError] = useState("");

	const interval = useMemo(() => {
		if (!date || !startTime || !hours) return null;
		const start = new Date(`${date}T${startTime}`);
		const end = new Date(start.getTime() + Number(hours) * 60 * 60 * 1000);
		return { startTime: start.toISOString(), endTime: end.toISOString() };
	}, [date, startTime, hours]);
	const mix = useGenerationMixForecast(show, hours, interval);
	const validationError = interval
		? Date.parse(interval.startTime) <= Date.now()
			? "Choose a reservation start time in the future."
			: Date.parse(interval.endTime) - Date.parse(interval.startTime) > 6 * 60 * 60 * 1000
				? "Reservations cannot be longer than 6 hours."
				: ""
		: "";

	useEffect(() => {
		if (!show) return;
		setDate("");
		setStartTime("09:00");
		setHours("1");
		setAvailability(null);
		setBookingError("");
	}, [show]);

	function chooseGreenestWindow() {
		if (!mix.greenestWindow) return;
		const start = new Date(mix.greenestWindow.from);
		setDate(localDateValue(start));
		setStartTime(localTimeValue(start));
		setAvailability(null);
		setBookingError("");
	}

	async function checkAvailability() {
		if (!interval || validationError) return;
		setChecking(true);
		setAvailability(null);
		setBookingError("");
		try {
			const params = new URLSearchParams({ stationId: String(station.id), ...interval });
			setAvailability(
				await readJson<boolean>(
					await fetch(`${API}/reservations/availability?${params}`),
				),
			);
		} catch (error) {
			setBookingError((error as Error).message);
		} finally {
			setChecking(false);
		}
	}

	async function reserve() {
		if (!interval || validationError) return;
		setSaving(true);
		setBookingError("");
		try {
			await readJson<Reservation>(
				await fetch(`${API}/reservations`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						userId: USER_ID,
						stationId: station.id,
						...interval,
					}),
				}),
			);
			await onReserved();
			onHide();
		} catch (error) {
			setBookingError((error as Error).message);
			setAvailability(null);
		} finally {
			setSaving(false);
		}
	}

	const today = localDateValue(localDay());
	const lastAvailableDate = localDateValue(localDay(2));

	return (
		<Modal show={show} onHide={onHide} centered scrollable size="xl">
			<Modal.Header closeButton>
				<Modal.Title>Reserve a connector</Modal.Title>
			</Modal.Header>
			<Modal.Body>
				<p>{station.address}, {station.city} · {station.connectorType}</p>
				<Stack gap={3}>
					<ReservationFields
						date={date}
						startTime={startTime}
						hours={hours}
						minDate={today}
						maxDate={lastAvailableDate}
						onDateChange={(value) => {
							setDate(value);
							setAvailability(null);
						}}
						onStartTimeChange={(value) => {
							setStartTime(value);
							setAvailability(null);
						}}
						onHoursChange={(value) => {
							setHours(value);
							setAvailability(null);
						}}
					/>
					{validationError && <Alert variant="warning">{validationError}</Alert>}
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
					<GenerationMixPanel
						greenestWindow={mix.greenestWindow}
						selectedMix={mix.selectedMix}
						selectedStart={interval?.startTime ?? null}
						selectedEnd={interval?.endTime ?? null}
						hourlyPoints={mix.hourlyPoints}
						loading={mix.loading}
						error={mix.error}
					/>
				</Stack>
			</Modal.Body>
			<Modal.Footer>
				<Button variant="secondary" onClick={onHide}>Close</Button>
				<Button
					variant="outline-success"
					disabled={!mix.greenestWindow || mix.loading}
					onClick={chooseGreenestWindow}
				>
					Use greenest time
				</Button>
				<Button
					variant="outline-success"
					disabled={!date || Boolean(validationError) || checking || saving}
					onClick={checkAvailability}
				>
					{checking ? <><Spinner size="sm" /> Checking</> : "Check availability"}
				</Button>
				<Button
					variant="success"
					disabled={availability !== true || Boolean(validationError) || saving}
					onClick={reserve}
				>
					{saving ? "Reserving…" : "Confirm reservation"}
				</Button>
			</Modal.Footer>
		</Modal>
	);
}
