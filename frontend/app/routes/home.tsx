import { useEffect, useState, type FormEvent } from "react";
import {
	Alert,
	Badge,
	Button,
	Card,
	Col,
	Container,
	Form,
	InputGroup,
	Nav,
	Navbar,
	Pagination,
	Row,
	Spinner,
	Stack,
	Table,
} from "react-bootstrap";
import type { Route } from "./+types/home";
import { ThemeToggle } from "../components/ThemeToggle";
import { API, readJson, type Page, type Station } from "../lib";

export function meta({}: Route.MetaArgs) {
	return [
		{ title: "CleanGas · Find a station" },
		{ name: "description", content: "Find and reserve a charging station." },
	];
}

export default function Home() {
	const [vendor, setVendor] = useState("");
	const [city, setCity] = useState("");
	const [filters, setFilters] = useState({ vendor: "", city: "" });
	const [page, setPage] = useState(0);
	const [stations, setStations] = useState<Page<Station> | null>(null);
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		let ignore = false;
		setLoading(true);
		const params = new URLSearchParams({
			page: String(page),
			size: "8",
			sort: "id,asc",
		});
		if (filters.vendor) params.set("vendor", filters.vendor);
		if (filters.city) params.set("city", filters.city);
		fetch(`${API}/stations?${params}`)
			.then(readJson<Page<Station>>)
			.then((data) => {
				if (!ignore) {
					setStations(data);
					setError("");
				}
			})
			.catch((e: Error) => {
				if (!ignore) setError(e.message);
			})
			.finally(() => {
				if (!ignore) setLoading(false);
			});
		return () => {
			ignore = true;
		};
	}, [page, filters]);

	function search(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setPage(0);
		setFilters({ vendor: vendor.trim(), city: city.trim() });
	}

	return (
		<>
			<Navbar bg="body" expand="lg">
				<Container>
					<Navbar.Brand href="/">
						CleanGas
					</Navbar.Brand>
					<Navbar.Toggle aria-controls="main-nav" />
					<Navbar.Collapse id="main-nav">
						<Nav className="ms-auto" as="div">
							<Stack direction="horizontal" gap={3}>
								<ThemeToggle />
								<Navbar.Text>Signed in as <strong>carman</strong></Navbar.Text>
							</Stack>
						</Nav>
					</Navbar.Collapse>
				</Container>
			</Navbar>
			<Container as="main">
				<Stack gap={3}>
					<div>
						<h1>Find a charging station</h1>
						<p>Browse stations and reserve a connector when it suits you.</p>
					</div>
					<Card>
						<Card.Body>
							<Form onSubmit={search}>
								<Row className="g-3">
									<Form.Group as={Col} md={6} controlId="vendor">
										<Form.Label>Vendor</Form.Label>
										<Form.Control
											placeholder="e.g. CleanGas"
											value={vendor}
											onChange={(e) => setVendor(e.target.value)}
										/>
									</Form.Group>
									<Form.Group as={Col} md={6} controlId="city">
										<Form.Label>City</Form.Label>
										<InputGroup>
											<Form.Control
												placeholder="e.g. Wroclaw"
												value={city}
												onChange={(e) => setCity(e.target.value)}
											/>
											<Button type="submit" variant="success">
												Search
											</Button>
										</InputGroup>
									</Form.Group>
								</Row>
							</Form>
						</Card.Body>
					</Card>
					{error && (
						<Alert variant="danger">
							{error} Make sure the backend is running at localhost:8080.
						</Alert>
					)}
					<Card>
						<Card.Header>
							<Stack direction="horizontal" gap={2}>
								<strong>Available stations</strong>
							<Badge bg="secondary">{stations?.page.totalElements ?? "—"}</Badge>
							</Stack>
						</Card.Header>
						<Table responsive hover>
							<thead>
								<tr>
									<th>Station</th>
									<th>Vendor</th>
									<th>Power</th>
									<th>Connector</th>
									<th>Price</th>
									<th> </th>
								</tr>
							</thead>
							<tbody>
								{loading && (
									<tr>
										<td colSpan={6}>
											<Spinner animation="border" size="sm" /> Loading stations…
										</td>
									</tr>
								)}
								{!loading &&
									stations?.content.map((station) => (
										<tr key={station.id}>
											<td>
												<strong>{station.address}</strong>
												<br />
												{station.city}
											</td>
											<td>{station.vendor}</td>
											<td>{station.power} kW</td>
											<td>
												{station.connectorType}
												<br />
												{station.connectorAmount} connectors
											</td>
											<td>{Number(station.pricePerKwh).toFixed(2)} / kWh</td>
											<td>
												<Button
									href={`/stations/${station.id}`}
													size="sm"
													variant="outline-success"
												>
													View station
												</Button>
											</td>
										</tr>
									))}
								{!loading && !error && stations?.content.length === 0 && (
									<tr>
										<td colSpan={6}>No stations match your search.</td>
									</tr>
								)}
							</tbody>
						</Table>
						<Card.Footer>
							<Stack direction="horizontal" gap={3}>
								<span>
									Showing {stations?.content.length ?? 0} of{" "}
									{stations?.page.totalElements ?? 0}
								</span>
								{stations && stations.page.totalPages > 1 && (
									<Pagination>
										<Pagination.Prev
											disabled={page === 0 || loading}
											onClick={() => setPage(page - 1)}
										/>
										{Array.from({ length: stations.page.totalPages }, (_, index) => (
											<Pagination.Item
												key={index}
												active={page === index}
												onClick={() => setPage(index)}
											>
												{index + 1}
											</Pagination.Item>
										))}
										<Pagination.Next
											disabled={page + 1 >= stations.page.totalPages || loading}
											onClick={() => setPage(page + 1)}
										/>
									</Pagination>
								)}
							</Stack>
						</Card.Footer>
					</Card>
				</Stack>
			</Container>
		</>
	);
}
