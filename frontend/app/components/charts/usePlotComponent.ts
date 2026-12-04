import { useEffect, useState, type ComponentType } from "react";
import type { PlotParams } from "react-plotly.js";

// load plotly in the browser to avoid server-side rendering errors
export function usePlotComponent() {
	const [Plot, setPlot] = useState<ComponentType<PlotParams> | null>(null);

	useEffect(() => {
		let active = true;
		import("react-plotly.js").then((module) => {
			if (active) setPlot(() => module.default);
		});
		return () => {
			active = false;
		};
	}, []);

	return Plot;
}
