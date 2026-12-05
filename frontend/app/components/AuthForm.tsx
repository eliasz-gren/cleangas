import { useState, type FormEvent } from "react";
import { Alert, Button, Card, Col, Container, Form, Row, Stack } from "react-bootstrap";
import { Link, useNavigate } from "react-router";
import { useAuth } from "../auth";
import { AppNavbar } from "./AppNavbar";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
	const isRegister = mode === "register";
	const { login, register } = useAuth();
	const navigate = useNavigate();
	const [email, setEmail] = useState("");
	const [alias, setAlias] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState("");
	const [success, setSuccess] = useState("");
	const [submitting, setSubmitting] = useState(false);

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError("");
		setSuccess("");
		setSubmitting(true);
		try {
			if (isRegister) {
				await register(email, alias, password);
				setSuccess("Your account is ready. Sign in to continue.");
			} else {
				await login(alias, password);
				navigate("/");
			}
		} catch (requestError) {
			setError((requestError as Error).message);
		} finally {
			setSubmitting(false);
		}
	}

	return (
		<>
			<AppNavbar id="auth-nav" />
			<Container as="main" className="py-4">
				<Row className="justify-content-center">
					<Col xs={12} md={8} lg={6}>
						<Stack gap={3}>
							<h1 className="h2">{isRegister ? "Create an account" : "Sign in"}</h1>
							<Card>
								<Card.Body>
									<Form onSubmit={submit}>
										<Stack gap={3}>
											{isRegister && (
												<Form.Group controlId="register-email">
													<Form.Label>Email</Form.Label>
													<Form.Control
														type="email"
														autoComplete="email"
														required
														maxLength={255}
														value={email}
														onChange={(event) => setEmail(event.target.value)}
													/>
												</Form.Group>
											)}
											<Form.Group controlId="auth-alias">
												<Form.Label>Alias</Form.Label>
												<Form.Control
													autoComplete="username"
													required
													maxLength={50}
													value={alias}
													onChange={(event) => setAlias(event.target.value)}
												/>
											</Form.Group>
											<Form.Group controlId="auth-password">
												<Form.Label>Password</Form.Label>
												<Form.Control
													type="password"
													autoComplete={isRegister ? "new-password" : "current-password"}
													required
													minLength={isRegister ? 8 : undefined}
													maxLength={72}
													value={password}
													onChange={(event) => setPassword(event.target.value)}
												/>
											</Form.Group>
											{error && <Alert variant="danger">{error}</Alert>}
											{success && <Alert variant="success">{success}</Alert>}
											<Button type="submit" variant="success" disabled={submitting}>
												{submitting ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
											</Button>
										</Stack>
									</Form>
								</Card.Body>
							</Card>
							<p>
								{isRegister ? "Already registered? " : "New to CleanGas? "}
								<Link to={isRegister ? "/login" : "/register"}>
									{isRegister ? "Sign in" : "Create an account"}
								</Link>
							</p>
						</Stack>
					</Col>
				</Row>
			</Container>
		</>
	);
}
