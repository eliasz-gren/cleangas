export const CARBON_API = "https://api.carbonintensity.org.uk";

export const CLEAN_FUELS = new Set([
	"biomass",
	"nuclear",
	"hydro",
	"wind",
	"solar",
]);

export type GenerationMixEntry = {
	fuel: string;
	perc: number;
};

export type GenerationPeriod = {
	from: string;
	to: string;
	generationmix: GenerationMixEntry[];
};

export type AverageMix = {
	from: number;
	to: number;
	values: Record<string, number>;
	cleanPercentage: number;
};

export type GreenWindow = AverageMix;

export type HourlyCleanPoint = {
	time: Date;
	percentage: number | null;
};

export function localDay(offset = 0): Date {
	const date = new Date();
	date.setHours(0, 0, 0, 0);
	date.setDate(date.getDate() + offset);
	return date;
}

export function localDateValue(date: Date): string {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	return `${year}-${month}-${day}`;
}

export function localTimeValue(date: Date): string {
	return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export function nextFullHour(now = new Date()): Date {
	const next = new Date(now);
	next.setMinutes(0, 0, 0);
	next.setHours(next.getHours() + 1);
	return next;
}

export function carbonPathTime(date: Date): string {
	return `${date.toISOString().slice(0, 16)}Z`;
}

export function averageMixForRange(
	periods: GenerationPeriod[],
	from: number,
	to: number,
): AverageMix | null {
	const duration = to - from;
	if (duration <= 0) return null;

	const totals: Record<string, number> = {};
	let covered = 0;
	for (const period of periods) {
		const periodStart = Date.parse(period.from);
		const periodEnd = Date.parse(period.to);
		const overlap = Math.max(
			0,
			Math.min(to, periodEnd) - Math.max(from, periodStart),
		);
		if (overlap === 0) continue;
		covered += overlap;
		for (const item of period.generationmix) {
			totals[item.fuel] = (totals[item.fuel] ?? 0) + item.perc * overlap;
		}
	}

	// reject windows with more than a minute of missing data
	if (covered < duration - 60_000) return null;
	const values = Object.fromEntries(
		Object.entries(totals).map(([fuel, total]) => [fuel, total / covered]),
	);
	const cleanPercentage = Object.entries(values).reduce(
		(sum, [fuel, value]) =>
			sum + (CLEAN_FUELS.has(fuel.toLowerCase()) ? value : 0),
		0,
	);
	return { from, to, values, cleanPercentage };
}

export function findGreenestWindow(
	periods: GenerationPeriod[],
	hours: number,
	earliestStart = Date.now(),
): GreenWindow | null {
	const duration = hours * 60 * 60 * 1000;
	let greenest: GreenWindow | null = null;
	for (const period of periods) {
		const start = Date.parse(period.from);
		if (start < earliestStart) continue;
		const candidate = averageMixForRange(periods, start, start + duration);
		if (
			candidate &&
			(!greenest || candidate.cleanPercentage > greenest.cleanPercentage)
		) {
			greenest = candidate;
		}
	}
	return greenest;
}

export function hourlyCleanPercentages(
	periods: GenerationPeriod[],
	from: Date,
	to: Date,
): HourlyCleanPoint[] {
	const points: HourlyCleanPoint[] = [];
	for (let time = from.getTime(); time < to.getTime(); time += 60 * 60 * 1000) {
		const average = averageMixForRange(periods, time, time + 60 * 60 * 1000);
		points.push({ time: new Date(time), percentage: average?.cleanPercentage ?? null });
	}
	return points;
}
