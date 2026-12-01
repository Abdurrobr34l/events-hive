import { pool } from "../../config/db";
import AppError from "../../utils/app-error";

//* CREATE BOOKING
const createBooking = async (
  attendeeId: number,
  eventId: number,
  ticketsBooked: number,
) => {
  const connectWithDb = await pool.connect();

  try {
    await connectWithDb.query("BEGIN");

    const eventResult = await connectWithDb.query(
      `SELECT * FROM events
     WHERE id = $1
     FOR UPDATE`,
      [eventId],
    );
    const event = eventResult.rows[0];

    if (!event) {
      throw new AppError("Event not found!!", 404);
    }
    //? Organizer cannot book
    if (event.organizer_id === attendeeId) {
      throw new AppError("Organizers cannot book their own events.", 403);
    }

    //? Is event date expired
    if (new Date(event.date) <= new Date()) {
      throw new AppError("This event has already passed.", 400);
    }

    //? Is tickets available
    if (ticketsBooked > event.available_seats) {
      throw new AppError("Not enough seats available.", 400);
    }

    //? Decrease evailable seat
    await connectWithDb.query(
      `UPDATE events
      SET available_seats = available_seats - $1,
      updated_at = CURRENT_TIMESTAMP
      WHERE id = $2`,
      [ticketsBooked, eventId],
    );

    //? Calculating total price
    const totalPrice = Number(event.price) * ticketsBooked;

    //? Adding booking in db
    const bookingResult = await connectWithDb.query(
      `INSERT INTO bookings (
       event_id,
       attendee_id,
       tickets_booked,
       total_price,
       status
       )
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [eventId, attendeeId, ticketsBooked, totalPrice, "confirmed"],
    );
    await connectWithDb.query("COMMIT");
    return bookingResult.rows[0];
  } catch (error) {
    await connectWithDb.query("ROLLBACK");
    throw error;
  } finally {
    connectWithDb.release();
  }
};

//* GET BOOKING
const getMyBookings = async (attendeeId: number) => {
  const result = await pool.query(
    `SELECT
       booking.*,
       json_build_object(
         'id', event.id,
         'title', event.title,
         'date', event.date,
         'location', event.location
       ) AS event
     FROM bookings booking
     JOIN events event ON booking.event_id = event.id
     WHERE booking.attendee_id = $1
     ORDER BY booking.created_at DESC`,
    [attendeeId],
  );

  return result.rows;
};

const cancelBooking = async (bookingId: number, attendeeId: number) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    //? Find and lock booking and event
    const bookingResult = await client.query(
      `SELECT
         booking.*,
         event.date AS event_date
       FROM bookings booking
       JOIN events event ON booking.event_id = event.id
       WHERE booking.id = $1
       FOR UPDATE OF booking, event`,
      [bookingId],
    );

    const booking = bookingResult.rows[0];

    if (!booking) {
      throw new AppError("Booking not found.", 404);
    }

    //? Check ownership
    if (booking.attendee_id !== attendeeId) {
      throw new AppError("You cannot cancel this booking.", 403);
    }

    //? Check booking status
    if (booking.status === "cancelled") {
      throw new AppError("Booking already cancelled.", 409);
    }

    //? Check event date
    if (new Date(booking.event_date) <= new Date()) {
      throw new AppError("Cannot cancel booking after event date.", 400);
    }

    //? Update booking status
    await client.query(
      `UPDATE bookings
       SET status = 'cancelled',
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [bookingId],
    );

    //? Restore available seats
    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id],
    );

    const updatedBooking = await client.query(
      `SELECT * FROM bookings WHERE id = $1`,
      [bookingId],
    );
    await client.query("COMMIT");

    return updatedBooking.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const bookingRepository = {
  createBooking,
  getMyBookings,
  cancelBooking,
};
