import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { localDateValue, localDay } from "../../carbon";
import { ReservationModal } from "./ReservationModal";
import type { Reservation, Station } from "../../lib";

const mocks = vi.hoisted(() => ({
	apiFetch: vi.fn(),
	readJson: vi.fn(),
}));

vi.mock("../../lib", () => ({
	API: "http://localhost:8080/api",
	apiFetch: mocks.apiFetch,
	readJson: mocks.readJson,
}));

vi.mock("./GenerationMixPanel", () => ({ GenerationMixPanel: () => null }));
vi.mock("./useGenerationMixForecast", () => ({
	useGenerationMixForecast: () => ({
		greenestWindow: null,
		selectedMix: null,
		hourlyPoints: [],
		loading: false,
		error: "",
	}),
}));

const station: Station = {
	id: 14,
	longitude: 17.0385,
	latitude: 51.1079,
	address: "Main Street 1",
	city: "Wroclaw",
	vendor: "CleanGas",
	power: 150,
	connectorAmount: 4,
	connectorType: "CCS",
	pricePerKwh: 1.25,
};

const createdReservation: Reservation = {
	id: 31,
	stationId: station.id,
	stationAddress: station.address,
	stationCity: station.city,
	startTime: "2027-01-15T10:00:00Z",
	endTime: "2027-01-15T11:00:00Z",
	status: "CONFIRMED",
	isMine: true,
};

describe("ReservationModal", () => {
	beforeEach(() => {
		mocks.apiFetch.mockReset();
		mocks.readJson.mockReset();
		mocks.apiFetch.mockImplementation(async (url: string, options?: RequestInit) => ({ url, options }));
		mocks.readJson.mockImplementation(async (response: { url: string }) => (
			response.url.includes("/availability?") ? true : createdReservation
		));
	});

	it("checks availability and confirms a reservation", async () => {
		const user = userEvent.setup();
		const onReserved = vi.fn().mockResolvedValue(undefined);
		const onHide = vi.fn();

		render(
			<ReservationModal station={station} show onHide={onHide} onReserved={onReserved} />,
		);

		fireEvent.change(screen.getByLabelText("Choose a date"), {
			target: { value: localDateValue(localDay(1)) },
		});
		await user.click(screen.getByRole("button", { name: "Check availability" }));
		expect(await screen.findByText("Available")).toBeTruthy();

		await user.click(screen.getByRole("button", { name: "Confirm reservation" }));
		await waitFor(() => expect(onReserved).toHaveBeenCalledOnce());
		expect(onHide).toHaveBeenCalledOnce();
		expect(mocks.apiFetch).toHaveBeenCalledWith(
			expect.stringContaining("/reservations"),
			expect.objectContaining({ method: "POST" }),
		);
	});
});
