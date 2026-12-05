import { Col, Form, Row } from "react-bootstrap";

export function ReservationFields({
	date,
	startTime,
	hours,
	minDate,
	maxDate,
	onDateChange,
	onStartTimeChange,
	onHoursChange,
}: {
	date: string;
	startTime: string;
	hours: string;
	minDate: string;
	maxDate: string;
	onDateChange: (value: string) => void;
	onStartTimeChange: (value: string) => void;
	onHoursChange: (value: string) => void;
}) {
	return (
		<Form>
			<Form.Group controlId="booking-date">
				<Form.Label>Choose a date</Form.Label>
				<Form.Control
					type="date"
					min={minDate}
					max={maxDate}
					value={date}
					onChange={(event) => onDateChange(event.target.value)}
				/>
			</Form.Group>
			<Row className="g-3">
				<Form.Group as={Col} xs={6} controlId="booking-start">
					<Form.Label>Start time</Form.Label>
					<Form.Control
						type="time"
						value={startTime}
						onChange={(event) => onStartTimeChange(event.target.value)}
					/>
				</Form.Group>
				<Form.Group as={Col} xs={6} controlId="booking-duration">
					<Form.Label>Duration</Form.Label>
					<Form.Select
						value={hours}
						onChange={(event) => onHoursChange(event.target.value)}
					>
						{Array.from({ length: 6 }, (_, index) => (
							<option key={index + 1} value={index + 1}>
								{index + 1} hour{index ? "s" : ""}
							</option>
						))}
					</Form.Select>
				</Form.Group>
			</Row>
		</Form>
	);
}
