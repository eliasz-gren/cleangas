export const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";

export type AuthUser = {
	id: number;
	email: string;
	alias: string;
};

export type Page<T> = {
	content: T[];
	page: {
		size: number;
		totalElements: number;
		totalPages: number;
		number: number;
	};
};

export type Station = {
	id: number;
	longitude: number;
	latitude: number;
	address: string;
	city: string;
	vendor: string;
	power: number;
	connectorAmount: number;
	connectorType: string;
	pricePerKwh: number;
};

export type Reservation = {
	id: number;
	stationId: number;
	stationAddress: string;
	stationCity: string;
	startTime: string;
	endTime: string;
	status: "CONFIRMED" | "CANCELLED";
	isMine: boolean;
};

type CsrfToken = { headerName: string; token: string };

let csrfTokenRequest: Promise<CsrfToken> | null = null;

export function clearCsrfToken() {
	csrfTokenRequest = null;
}

async function getCsrfToken() {
	if (!csrfTokenRequest) {
		csrfTokenRequest = fetch(`${API}/auth/csrf`, { credentials: "include" })
			.then(readJson<CsrfToken>)
			.catch((error: Error) => {
				csrfTokenRequest = null;
				throw error;
			});
	}
	return csrfTokenRequest;
}

export async function apiFetch(url: string, options: RequestInit = {}) {
	const headers = new Headers(options.headers);
	const method = (options.method ?? "GET").toUpperCase();
	if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
		const csrf = await getCsrfToken();
		headers.set("X-XSRF-TOKEN", csrf.token);
	}
	const response = await fetch(url, { ...options, headers, credentials: "include" });
	if (response.status === 401 && typeof window !== "undefined") {
		window.dispatchEvent(new Event("cleangas:unauthorized"));
	}
	return response;
}

export async function readJson<T>(response: Response): Promise<T> {
	if (!response.ok) {
		let message = "Something went wrong. Please try again.";
		try {
			const body = await response.json();
			message = body.detail || body.message || message;
		} catch {
			/* use the default message */
		}
		throw new Error(message);
	}
	return response.json() as Promise<T>;
}

export function formatDate(value: string) {
	return new Date(value).toLocaleString(undefined, {
		dateStyle: "medium",
		timeStyle: "short",
	});
}
