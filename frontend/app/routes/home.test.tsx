import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Home from "./home";

vi.mock("../components/AppNavbar", () => ({ AppNavbar: () => null }));

const makeStation = (id: number, address: string, city: string) => ({
	id,
	longitude: 17.0385,
	latitude: 51.1079,
	address,
	city,
	vendor: "CleanGas",
	power: 150,
	connectorAmount: 4,
	connectorType: "CCS",
	pricePerKwh: 1.25,
});

describe("Home station search", () => {
	let fetchMock: ReturnType<typeof vi.fn>;

	beforeEach(() => {
		fetchMock = vi.fn(async (input: RequestInfo | URL) => {
			const url = new URL(String(input));
			const requestedPage = Number(url.searchParams.get("page"));
			const city = url.searchParams.get("city");
			const content = city
				? [makeStation(requestedPage + 1, requestedPage === 0 ? "Gdansk Plaza" : "Gdansk East", city)]
				: [makeStation(requestedPage + 1, requestedPage === 0 ? "Wroclaw Central" : "Poznan North", requestedPage === 0 ? "Wroclaw" : "Poznan")];

			return {
				ok: true,
				json: async () => ({
					content,
					page: { size: 8, totalElements: 16, totalPages: 2, number: requestedPage },
				}),
			} as Response;
		});
		vi.stubGlobal("fetch", fetchMock);
	});

	it("filters by city and moves to the next page", async () => {
		const user = userEvent.setup();
		render(<Home />);

		expect(await screen.findAllByText("Wroclaw Central")).toHaveLength(2);
		await user.type(screen.getByLabelText("City"), "Gdansk");
		await user.type(screen.getByLabelText("Vendor"), "CleanGas");
		await user.click(screen.getByRole("button", { name: "Search" }));

		expect(await screen.findAllByText("Gdansk Plaza")).toHaveLength(2);
		await waitFor(() => {
			expect(fetchMock.mock.calls.some(([input]) => {
				const url = new URL(String(input));
				return url.searchParams.get("city") === "Gdansk"
					&& url.searchParams.get("vendor") === "CleanGas";
			})).toBe(true);
		});

		await user.click(screen.getByRole("button", { name: "Next" }));
		expect(await screen.findAllByText("Gdansk East")).toHaveLength(2);
	});
});
