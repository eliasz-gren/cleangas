import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { StationDetails } from "./StationDetails";
import type { Station } from "../../lib";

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

describe("StationDetails", () => {
	it("shows station information and calls the reserve action", async () => {
		const user = userEvent.setup();
		const onReserve = vi.fn();

		render(<StationDetails station={station} canReserve onReserve={onReserve} />);

		expect(screen.getByRole("heading", { name: "Main Street 1" })).toBeTruthy();
		expect(screen.getByText("CleanGas · Wroclaw")).toBeTruthy();
		expect(screen.getByText("150 kW")).toBeTruthy();
		await user.click(screen.getByRole("button", { name: "Reserve this station" }));
		expect(onReserve).toHaveBeenCalledOnce();
	});

	it("hides reservation action when the visitor is signed out", () => {
		render(<StationDetails station={station} canReserve={false} onReserve={vi.fn()} />);

		expect(screen.queryByRole("button", { name: "Reserve this station" })).toBeNull();
	});
});
