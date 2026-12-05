import { useEffect, useMemo, useState } from "react";
import FullCalendar from "@fullcalendar/react";
import bootstrap5Plugin from "@fullcalendar/bootstrap5";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import listPlugin from "@fullcalendar/react/list";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import type { EventInput } from "@fullcalendar/react";
import { Alert, Button, Card, Form, Spinner, Stack } from "react-bootstrap";
import { API, CURRENT_USER_ID, readJson, type Page, type Reservation } from "../../lib";
import "bootstrap-icons/font/bootstrap-icons.css";
import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/bootstrap5/theme.css";

function escapeCalendarText(value: string) {
	return value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

function toCalendarDate(value: string) {
	return new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function downloadCalendar(reservations: Reservation[]) {
	const events = reservations.map((reservation) => [
		"BEGIN:VEVENT",
		`UID:cleangas-reservation-${reservation.id}@cleangas`,
		`DTSTAMP:${toCalendarDate(new Date().toISOString())}`,
		`DTSTART:${toCalendarDate(reservation.startTime)}`,
		`DTEND:${toCalendarDate(reservation.endTime)}`,
		`SUMMARY:${escapeCalendarText(`CleanGas reservation at ${reservation.stationAddress}, ${reservation.stationCity}`)}`,
		`DESCRIPTION:${escapeCalendarText(`Reservation ${reservation.id}`)}`,
		"END:VEVENT",
	].join("\r\n"));
	const calendar = [
		"BEGIN:VCALENDAR",
		"VERSION:2.0",
		"PRODID:-//CleanGas//Station Reservations//EN",
		"CALSCALE:GREGORIAN",
		...events,
		"END:VCALENDAR",
	].join("\r\n");
	const url = URL.createObjectURL(new Blob([calendar], { type: "text/calendar;charset=utf-8" }));
	const link = document.createElement("a");
	link.href = url;
	link.download = "cleangas-reservations.ics";
	link.click();
	URL.revokeObjectURL(url);
}

export function StationReservationCalendar({ stationId }: { stationId: number }) {
	const [reservations, setReservations] = useState<Reservation[]>([]);
	const [showOthers, setShowOthers] = useState(true);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	useEffect(() => {
		let ignore = false;
		setLoading(true);
		const pageSize = 100;

		async function loadReservations() {
			const firstParams = new URLSearchParams({ page: "0", size: String(pageSize), sort: "startTime,asc" });
			const firstPage = await readJson<Page<Reservation>>(
				await fetch(`${API}/reservations/station/${stationId}?${firstParams}`),
			);
			const remainingPages = await Promise.all(
				Array.from({ length: Math.max(0, firstPage.page.totalPages - 1) }, async (_, index) => {
					const params = new URLSearchParams({ page: String(index + 1), size: String(pageSize), sort: "startTime,asc" });
					return readJson<Page<Reservation>>(
						await fetch(`${API}/reservations/station/${stationId}?${params}`),
					);
				}),
			);
			return [firstPage, ...remainingPages].flatMap((page) => page.content);
		}

		loadReservations()
			.then((data) => {
				if (!ignore) {
					setReservations(data);
					setError("");
				}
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
	}, [stationId]);

	const activeReservations = useMemo(
		() => reservations.filter((reservation) => reservation.status !== "CANCELLED"),
		[reservations],
	);
	const ownReservations = useMemo(
		() => activeReservations.filter((reservation) => reservation.userId === CURRENT_USER_ID),
		[activeReservations],
	);
	const visibleReservations = useMemo(
		() => activeReservations.filter((reservation) => showOthers || reservation.userId === CURRENT_USER_ID),
		[activeReservations, showOthers],
	);
	const calendarEvents = useMemo<EventInput[]>(() => visibleReservations.map((reservation) => {
		const isCurrentUser = reservation.userId === CURRENT_USER_ID;
		const color = isCurrentUser ? "#198754" : "#dc3545";
		return {
			id: String(reservation.id),
			title: `${isCurrentUser ? "You" : "Other user"} · ${reservation.stationCity}`,
			start: reservation.startTime,
			end: reservation.endTime,
			backgroundColor: color,
			borderColor: color,
			textColor: "#ffffff",
		};
	}), [visibleReservations]);

	return (
		<Card>
			<Card.Header>
				<Stack direction="horizontal" gap={3}>
					<Card.Title>Reservation calendar</Card.Title>
					<Form.Check
						type="switch"
						id={`show-other-reservations-${stationId}`}
						label="Other users"
						checked={showOthers}
						onChange={(event) => setShowOthers(event.target.checked)}
					/>
					<Button
						className="ms-auto"
						variant="outline-secondary"
						disabled={ownReservations.length === 0}
						onClick={() => downloadCalendar(ownReservations)}
					>
						Export .ics
					</Button>
				</Stack>
			</Card.Header>
			<Card.Body>
				<Stack direction="horizontal" gap={3}>
					<span><span aria-hidden="true" style={{ color: "#198754" }}>●</span> Your reservations</span>
					<span><span aria-hidden="true" style={{ color: "#dc3545" }}>●</span> Other users</span>
				</Stack>
				{error && <Alert variant="danger">{error}</Alert>}
				{loading ? (
					<Spinner animation="border" role="status" aria-label="Loading reservations" />
				) : (
					<FullCalendar
						plugins={[bootstrap5Plugin, dayGridPlugin, timeGridPlugin, listPlugin]}
						initialView="dayGridMonth"
						headerToolbar={{ start: "prev,next today", center: "title", end: "dayGridMonth,timeGridWeek,listMonth" }}
						timeZone="local"
						height="auto"
						events={calendarEvents}
						noEventsContent="No reservations"
					/>
				)}
			</Card.Body>
		</Card>
	);
}
