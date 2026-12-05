export const API = "http://localhost:8080/api";
export const CURRENT_USER_ID = 1; // carman is the first user in the sample data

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
	userId: number;
	stationId: number;
	stationAddress: string;
	stationCity: string;
	startTime: string;
	endTime: string;
	status: "CONFIRMED" | "CANCELLED";
};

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
