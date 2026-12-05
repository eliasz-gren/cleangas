import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthForm } from "./AuthForm";

const authMocks = vi.hoisted(() => ({
	login: vi.fn(),
	register: vi.fn(),
	useAuth: vi.fn(),
}));

vi.mock("../auth", () => ({ useAuth: authMocks.useAuth }));
vi.mock("./AppNavbar", () => ({ AppNavbar: () => null }));

function CurrentPath() {
	return <output aria-label="Current path">{useLocation().pathname}</output>;
}

describe("AuthForm", () => {
	beforeEach(() => {
		authMocks.login.mockReset();
		authMocks.register.mockReset();
		authMocks.useAuth.mockReturnValue({
			login: authMocks.login,
			register: authMocks.register,
		});
	});

	it("submits login credentials and navigates to the home page", async () => {
		const user = userEvent.setup();
		authMocks.login.mockResolvedValue(undefined);

		render(
			<MemoryRouter initialEntries={["/login"]}>
				<AuthForm mode="login" />
				<CurrentPath />
			</MemoryRouter>,
		);

		await user.type(screen.getByLabelText("Alias"), "carman");
		await user.type(screen.getByLabelText("Password"), "password123");
		await user.click(screen.getByRole("button", { name: "Sign in" }));

		expect(authMocks.login).toHaveBeenCalledWith("carman", "password123");
		expect(screen.getByLabelText("Current path").textContent).toBe("/");
	});

	it("submits registration details and displays the success message", async () => {
		const user = userEvent.setup();
		authMocks.register.mockResolvedValue(undefined);

		render(
			<MemoryRouter initialEntries={["/register"]}>
				<AuthForm mode="register" />
			</MemoryRouter>,
		);

		await user.type(screen.getByLabelText("Email"), "driver@example.com");
		await user.type(screen.getByLabelText("Alias"), "driver");
		await user.type(screen.getByLabelText("Password"), "password123");
		await user.click(screen.getByRole("button", { name: "Create account" }));

		expect(authMocks.register).toHaveBeenCalledWith("driver@example.com", "driver", "password123");
		expect(screen.getByText("Your account is ready. Sign in to continue.")).toBeTruthy();
	});
});
