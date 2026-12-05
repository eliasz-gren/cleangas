import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { StationReservations } from "./StationReservations";
import type { Page, Reservation } from "../../lib";

const reservations: Reservation[] = [
	{
		id: 21,
		stationId: 14,
		stationAddress: "Main Street 1",
		stationCity: "Wroclaw",
		startTime: "2027-01-15T10:00:00Z",
		endTime: "2027-01-15T11:00:00Z",
		status: "CONFIRMED",
		isMine: true,
	},
	{
		id: 22,
		stationId: 14,
		stationAddress: "Main Street 1",
		stationCity: "Wroclaw",
		startTime: "2027-01-15T12:00:00Z",
		endTime: "2027-01-15T13:00:00Z",
		status: "CONFIRMED",
		isMine: false,
	},
	{
		id: 23,
		stationId: 14,
		stationAddress: "Main Street 1",
		stationCity: "Wroclaw",
		startTime: "2027-01-15T14:00:00Z",
		endTime: "2027-01-15T15:00:00Z",
		status: "CANCELLED",
		isMine: true,
	},
];

const page: Page<Reservation> = {
	content: reservations,
	page: { size: 10, totalElements: 23, totalPages: 3, number: 0 },
};

describe("StationReservations", () => {
	it("only offers cancellation for the caller's confirmed reservations", () => {
		render(
			<StationReservations
				reservations={page}
				page={0}
				totalPages={3}
				loading={false}
				onPageChange={vi.fn()}
				onCancel={vi.fn()}
			/>,
		);

		// The component renders both desktop and mobile layouts; CSS selects which is visible.
		expect(screen.getAllByRole("button", { name: "Cancel" })).toHaveLength(2);
		expect(screen.getAllByText("confirmed")).toHaveLength(4);
		expect(screen.getAllByText("cancelled")).toHaveLength(2);
	});

	it("calls the cancel and page-change handlers", async () => {
		const user = userEvent.setup();
		const onCancel = vi.fn();
		const onPageChange = vi.fn();

		render(
			<StationReservations
				reservations={page}
				page={0}
				totalPages={3}
				loading={false}
				onPageChange={onPageChange}
				onCancel={onCancel}
			/>,
		);

		await user.click(screen.getAllByRole("button", { name: "Cancel" })[0]);
		expect(onCancel).toHaveBeenCalledWith(21);
		await user.click(screen.getByRole("button", { name: "Next" }));
		expect(onPageChange).toHaveBeenCalledWith(1);
	});
});
