import { useState } from "react";
import {
	Badge,
	Button,
	Card,
	Pagination,
	Stack,
	Table,
} from "react-bootstrap";
import { formatDate, type Page, type Reservation } from "../../lib";

export function StationReservations({
	reservations,
	page,
	totalPages,
	loading,
	onPageChange,
	onCancel,
}: {
	reservations: Page<Reservation> | null;
	page: number;
	totalPages: number;
	loading: boolean;
	onPageChange: (page: number) => void;
	onCancel: (reservationId: number) => void | Promise<void>;
}) {
	const [cancellingId, setCancellingId] = useState<number | null>(null);

	async function cancel(reservationId: number) {
		setCancellingId(reservationId);
		await onCancel(reservationId);
		setCancellingId(null);
	}

	return (
		<Card>
			<Card.Header>
				<Stack direction="horizontal" gap={2}>
					<strong>Reservations</strong>
					<Badge bg="secondary">{reservations?.page.totalElements ?? 0}</Badge>
				</Stack>
			</Card.Header>
			<div className="d-md-none">
				{reservations?.content.map((reservation) => (
					<div key={reservation.id} className="border-bottom p-3">
						<div className="d-flex align-items-center justify-content-between gap-2 mb-2">
							<strong>Reservation #{reservation.id}</strong>
							<Badge bg={reservation.status === "CONFIRMED" ? "success" : "secondary"}>
								{reservation.status.toLowerCase()}
							</Badge>
						</div>
						<dl className="row small mb-0">
							<dt className="col-4">Start</dt><dd className="col-8">{formatDate(reservation.startTime)}</dd>
							<dt className="col-4">End</dt><dd className="col-8">{formatDate(reservation.endTime)}</dd>
						</dl>
						{reservation.status === "CONFIRMED" && reservation.isMine && (
							<Button
								className="w-100 mt-2"
								size="sm"
								variant="outline-danger"
								disabled={cancellingId === reservation.id}
								onClick={() => cancel(reservation.id)}
							>
								{cancellingId === reservation.id ? "Cancelling…" : "Cancel"}
							</Button>
						)}
					</div>
				))}
				{!loading && reservations?.content.length === 0 && (
					<p className="p-3 mb-0">There are no reservations yet.</p>
				)}
			</div>
			<div className="d-none d-md-block">
			<Table responsive hover className="mb-0">
				<thead>
					<tr>
						<th>Reservation</th>
						<th>Start</th>
						<th>End</th>
						<th>Status</th>
						<th> </th>
					</tr>
				</thead>
				<tbody>
					{reservations?.content.map((reservation) => (
						<tr key={reservation.id}>
							<td>#{reservation.id}</td>
							<td>{formatDate(reservation.startTime)}</td>
							<td>{formatDate(reservation.endTime)}</td>
							<td>
								<Badge bg={reservation.status === "CONFIRMED" ? "success" : "secondary"}>
									{reservation.status.toLowerCase()}
								</Badge>
							</td>
							<td>
								{reservation.status === "CONFIRMED" && reservation.isMine && (
									<Button
										size="sm"
										variant="outline-danger"
										disabled={cancellingId === reservation.id}
										onClick={() => cancel(reservation.id)}
									>
										{cancellingId === reservation.id ? "Cancelling…" : "Cancel"}
									</Button>
								)}
							</td>
						</tr>
					))}
					{!loading && reservations?.content.length === 0 && (
						<tr><td colSpan={5}>There are no reservations yet.</td></tr>
					)}
				</tbody>
			</Table>
			</div>
			<Card.Footer>
				<div className="d-flex flex-column flex-sm-row align-items-center justify-content-between gap-2">
					<span>Showing {reservations?.content.length ?? 0} of {reservations?.page.totalElements ?? 0}</span>
					{totalPages > 1 && (
						<>
							<span className="d-sm-none">Page {page + 1} of {totalPages}</span>
							<Pagination className="mb-0 flex-wrap justify-content-center">
							<Pagination.Prev disabled={page === 0 || loading} onClick={() => onPageChange(page - 1)} />
							{Array.from({ length: totalPages }, (_, index) => (
								<Pagination.Item className="d-none d-sm-block" key={index} active={page === index} onClick={() => onPageChange(index)}>
									{index + 1}
								</Pagination.Item>
							))}
							<Pagination.Next disabled={page + 1 >= totalPages || loading} onClick={() => onPageChange(page + 1)} />
							</Pagination>
						</>
					)}
				</div>
			</Card.Footer>
		</Card>
	);
}
