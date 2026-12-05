import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ReservationFields } from "./ReservationFields";

describe("ReservationFields", () => {
	it("reports the selected reservation duration", async () => {
		const user = userEvent.setup();
		const onHoursChange = vi.fn();

		render(
			<ReservationFields
				date="2027-01-15"
				startTime="09:00"
				hours="1"
				minDate="2027-01-15"
				maxDate="2027-01-17"
				onDateChange={vi.fn()}
				onStartTimeChange={vi.fn()}
				onHoursChange={onHoursChange}
			/>,
		);

		await user.selectOptions(screen.getByLabelText("Duration"), "3");
		expect(onHoursChange).toHaveBeenCalledWith("3");
	});
});
