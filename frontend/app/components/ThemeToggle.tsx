import { Button } from "react-bootstrap";
import { useTheme } from "../root";

export function ThemeToggle() {
	const { theme, toggleTheme } = useTheme();
	const targetTheme = theme === "dark" ? "light" : "dark";

	return (
		<Button
			variant="outline-secondary"
			size="sm"
			aria-label={`Switch to ${targetTheme} theme`}
			aria-pressed={theme === "dark"}
			onClick={toggleTheme}
		>
			{targetTheme === "dark" ? "Dark mode" : "Light mode"}
		</Button>
	);
}
