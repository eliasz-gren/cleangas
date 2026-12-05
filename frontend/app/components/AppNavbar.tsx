import { useState } from "react";
import { Button, Container, Nav, Navbar, Spinner, Stack } from "react-bootstrap";
import { useAuth } from "../auth";
import { ThemeToggle } from "./ThemeToggle";

export function AppNavbar({ id }: { id: string }) {
	const { user, loading, logout } = useAuth();
	const [error, setError] = useState("");

	async function signOut() {
		setError("");
		try {
			await logout();
		} catch (requestError) {
			setError((requestError as Error).message);
		}
	}

	return (
		<>
			<Navbar bg="body" expand="lg">
				<Container>
					<Navbar.Brand href="/">CleanGas</Navbar.Brand>
					<Navbar.Toggle aria-controls={id} />
					<Navbar.Collapse id={id}>
						<Nav className="ms-auto" as="div">
							<Stack gap={2} className="flex-column flex-sm-row align-items-stretch align-items-sm-center">
								<ThemeToggle />
								{loading ? (
									<Spinner size="sm" animation="border" role="status" aria-label="Checking sign-in" />
								) : user ? (
									<>
										<Navbar.Text>Signed in as <strong>{user.alias}</strong></Navbar.Text>
										<Button size="sm" variant="outline-secondary" onClick={signOut}>Sign out</Button>
									</>
								) : (
									<>
										<Nav.Link href="/login">Sign in</Nav.Link>
										<Nav.Link href="/register">Register</Nav.Link>
									</>
								)}
							</Stack>
						</Nav>
					</Navbar.Collapse>
				</Container>
			</Navbar>
			{error && <Container><div role="alert">{error}</div></Container>}
		</>
	);
}
