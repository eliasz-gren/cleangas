import { Alert, Container } from "react-bootstrap";

export function Welcome() {
	return (
		<Container as="main">
			<Alert variant="info">
				<Alert.Heading>Welcome</Alert.Heading>
				<p>Browse charging stations and make a reservation.</p>
			</Alert>
		</Container>
	);
}
