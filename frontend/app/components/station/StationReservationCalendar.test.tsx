import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StationReservationCalendar } from "./StationReservationCalendar";
import type { Page, Reservation } from "../../lib";

const mocks = vi.hoisted(() => ({
	apiFetch: vi.fn(),
	readJson: vi.fn(),
}));

vi.mock("../../lib", () => ({
	API: "http://localhost:8080/api",
	apiFetch: mocks.apiFetch,
	readJson: mocks.readJson,
}));

vi.mock("@fullcalendar/react", () => ({
	default: ({
		events,
		initialView,
	}: {
		events: Array<{ id: string; title: string; color: string }>;
		initialView: string;
	}) => (
		<div data-testid="full-calendar" data-view={initialView}>
			{events.map((event) => (
				<div key={event.id} data-testid="calendar-event" data-color={event.color}>
					{event.title}
				</div>
			))}
		</div>
	),
}));
vi.mock("@fullcalendar/bootstrap5", () => ({ default: {} }));
vi.mock("@fullcalendar/react/daygrid", () => ({ default: {} }));
vi.mock("@fullcalendar/react/list", () => ({ default: {} }));
vi.mock("@fullcalendar/react/timegrid", () => ({ default: {} }));
vi.mock("@fullcalendar/react/skeleton.css", () => ({}));
vi.mock("@fullcalendar/bootstrap5/theme.css", () => ({}));

const reservations: Reservation[] = [
	{
		id: 41,
		stationId: 14,
		stationAddress: "Main Street 1",
		stationCity: "Wroclaw",
		startTime: "2027-01-15T10:00:00Z",
		endTime: "2027-01-15T11:00:00Z",
		status: "CONFIRMED",
		isMine: true,
	},
	{
		id: 42,
		stationId: 14,
		stationAddress: "Main Street 1",
		stationCity: "Wroclaw",
		startTime: "2027-01-15T12:00:00Z",
		endTime: "2027-01-15T13:00:00Z",
		status: "CONFIRMED",
		isMine: false,
	},
];

const reservationPage: Page<Reservation> = {
	content: reservations,
	page: { size: 100, totalElements: 2, totalPages: 1, number: 0 },
};

describe("StationReservationCalendar", () => {
	let mediaQuery: {
		matches: boolean;
		listener?: (event: Event) => void;
	};

	beforeEach(() => {
		mocks.apiFetch.mockReset();
		mocks.readJson.mockReset();
		mocks.apiFetch.mockResolvedValue({});
		mocks.readJson.mockResolvedValue(reservationPage);
		mediaQuery = { matches: false };
		vi.stubGlobal("matchMedia", () => ({
			get matches() { return mediaQuery.matches; },
			addEventListener: (_type: string, listener: (event: Event) => void) => {
				mediaQuery.listener = listener;
			},
			removeEventListener: vi.fn(),
		}));
	});

	it("colors caller and other reservations to match the legend", async () => {
		render(<StationReservationCalendar stationId={14} />);

		const ownEvent = await screen.findByText("You · Wroclaw");
		const otherEvent = screen.getByText("Other user · Wroclaw");
		expect(ownEvent.getAttribute("data-color")).toBe("#198754");
		expect(otherEvent.getAttribute("data-color")).toBe("#dc3545");
	});

	it("switches to the agenda view on narrow screens", async () => {
		render(<StationReservationCalendar stationId={14} />);
		const calendar = await screen.findByTestId("full-calendar");
		expect(calendar.getAttribute("data-view")).toBe("dayGridMonth");

		act(() => {
			mediaQuery.matches = true;
			mediaQuery.listener?.(new Event("change"));
		});

		expect(screen.getByTestId("full-calendar").getAttribute("data-view")).toBe("listMonth");
	});
});
