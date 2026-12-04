import { useEffect, useMemo, useState } from "react";
import {
	averageMixForRange,
	carbonPathTime,
	CARBON_API,
	findGreenestWindow,
	hourlyCleanPercentages,
	localDay,
	type AverageMix,
	type GenerationPeriod,
	type HourlyCleanPoint,
} from "../../carbon";

export function useGenerationMixForecast(
	enabled: boolean,
	hours: string,
	interval: { startTime: string; endTime: string } | null,
) {
	const [periods, setPeriods] = useState<GenerationPeriod[]>([]);
	const [range, setRange] = useState<{ from: Date; to: Date } | null>(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");

	useEffect(() => {
		if (!enabled) return;
		let ignore = false;
		const requestedRange = { from: localDay(), to: localDay(3) };
		setPeriods([]);
		setRange(requestedRange);
		setLoading(true);
		setError("");

		const from = carbonPathTime(requestedRange.from);
		const to = carbonPathTime(requestedRange.to);
		fetch(`${CARBON_API}/generation/${from}/${to}`)
			.then(async (response) => {
				if (!response.ok) {
					const body = await response.json().catch(() => null);
					throw new Error(body?.error?.message ?? "Could not load generation mix data.");
				}
				return response.json() as Promise<{ data: GenerationPeriod[] }>;
			})
			.then((body) => {
				if (!ignore) setPeriods(body.data ?? []);
			})
			.catch((requestError: Error) => {
				if (!ignore) setError(requestError.message);
			})
			.finally(() => {
				if (!ignore) setLoading(false);
			});

		return () => {
			ignore = true;
		};
	}, [enabled]);

	const greenestWindow = useMemo(
		() => findGreenestWindow(periods, Number(hours)),
		[periods, hours],
	);
	const selectedMix: AverageMix | null = useMemo(() => {
		if (!interval) return null;
		return averageMixForRange(
			periods,
			Date.parse(interval.startTime),
			Date.parse(interval.endTime),
		);
	}, [periods, interval]);
	const hourlyPoints: HourlyCleanPoint[] = useMemo(
		() => range ? hourlyCleanPercentages(periods, range.from, range.to) : [],
		[periods, range],
	);

	return { greenestWindow, selectedMix, hourlyPoints, loading, error };
}
