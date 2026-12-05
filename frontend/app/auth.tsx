import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { API, apiFetch, clearCsrfToken, readJson, type AuthUser } from "./lib";

type AuthContextValue = {
	user: AuthUser | null;
	loading: boolean;
	login: (alias: string, password: string) => Promise<void>;
	register: (email: string, alias: string, password: string) => Promise<void>;
	logout: () => Promise<void>;
};

type LoginResponse = { user: AuthUser };

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
	const [user, setUser] = useState<AuthUser | null>(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		let ignore = false;
		const handleUnauthorized = () => {
			clearCsrfToken();
			setUser(null);
		};
		window.addEventListener("cleangas:unauthorized", handleUnauthorized);

		apiFetch(`${API}/auth/me`)
			.then(async (response) => {
				if (response.status === 401) return null;
				return readJson<AuthUser>(response);
			})
			.then((currentUser) => {
				if (!ignore) setUser(currentUser ?? null);
			})
			.catch(() => {
				if (!ignore) setUser(null);
			})
			.finally(() => {
				if (!ignore) setLoading(false);
			});

		return () => {
			ignore = true;
			window.removeEventListener("cleangas:unauthorized", handleUnauthorized);
		};
	}, []);

	async function login(alias: string, password: string) {
		const response = await apiFetch(`${API}/auth/login`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ alias, password }),
		});
		const result = await readJson<LoginResponse>(response);
		clearCsrfToken();
		setUser(result.user);
	}

	async function register(email: string, alias: string, password: string) {
		await readJson<AuthUser>(await apiFetch(`${API}/auth/register`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ email, alias, password }),
		}));
	}

	async function logout() {
		const response = await apiFetch(`${API}/auth/logout`, { method: "POST" });
		if (!response.ok) await readJson<void>(response);
		clearCsrfToken();
		setUser(null);
	}

	return (
		<AuthContext.Provider value={{ user, loading, login, register, logout }}>
			{children}
		</AuthContext.Provider>
	);
}

export function useAuth() {
	const context = useContext(AuthContext);
	if (!context) throw new Error("useAuth must be used within the auth provider");
	return context;
}
