import { createContext, useContext, useEffect, useState } from "react";
import {
	isRouteErrorResponse,
	Links,
	Meta,
	Outlet,
	Scripts,
	ScrollRestoration,
} from "react-router";

import type { Route } from "./+types/root";
import { AuthProvider } from "./auth";
import "bootstrap/dist/css/bootstrap.min.css";
import "./responsive.css";
import { Alert, Container } from "react-bootstrap";

type Theme = "light" | "dark";
type ThemeContextValue = { theme: Theme; toggleTheme: () => void };

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function Layout({ children }: { children: React.ReactNode }) {
	return (
		<html lang="en" data-bs-theme="light" suppressHydrationWarning>
			<head>
				<meta charSet="utf-8" />
				<meta name="viewport" content="width=device-width, initial-scale=1" />
				{/* apply the saved theme before bootstrap styles load */}
				<script
					dangerouslySetInnerHTML={{
						__html: `(function(){try{var saved=localStorage.getItem("cleangas-theme");var theme=saved==="dark"||saved==="light"?saved:(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.setAttribute("data-bs-theme",theme)}catch(_){}})();`,
					}}
				/>
				<Meta />
				<Links />
			</head>
			<body>
				{children}
				<ScrollRestoration />
				<Scripts />
			</body>
		</html>
	);
}

export default function App() {
	const [theme, setTheme] = useState<Theme>("light");
	const [themeReady, setThemeReady] = useState(false);

	useEffect(() => {
		const savedTheme = window.localStorage.getItem("cleangas-theme");
		if (savedTheme === "light" || savedTheme === "dark") {
			setTheme(savedTheme);
		} else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
			setTheme("dark");
		}
		setThemeReady(true);
	}, []);

	useEffect(() => {
		if (!themeReady) return;
		document.documentElement.setAttribute("data-bs-theme", theme);
		window.localStorage.setItem("cleangas-theme", theme);
	}, [theme, themeReady]);

	function toggleTheme() {
		setTheme((current) => current === "light" ? "dark" : "light");
	}

	return (
		<ThemeContext.Provider value={{ theme, toggleTheme }}>
			<AuthProvider>
				<Outlet />
			</AuthProvider>
		</ThemeContext.Provider>
	);
}

export function useTheme() {
	const context = useContext(ThemeContext);
	if (!context) throw new Error("useTheme must be used within the app theme provider");
	return context;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
	let message = "Oops!";
	let details = "An unexpected error occurred.";
	let stack: string | undefined;

	if (isRouteErrorResponse(error)) {
		message = error.status === 404 ? "404" : "Error";
		details =
			error.status === 404
				? "The requested page could not be found."
				: error.statusText || details;
	} else if (import.meta.env.DEV && error && error instanceof Error) {
		details = error.message;
		stack = error.stack;
	}

	return (
		<Container as="main">
			<Alert variant="danger">
				<Alert.Heading>{message}</Alert.Heading>
				<p>{details}</p>
				{stack && (
					<pre>
						<code>{stack}</code>
					</pre>
				)}
			</Alert>
		</Container>
	);
}
