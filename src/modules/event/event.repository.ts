import { pool } from "../../config/db";
import type { CreateEventData, UpdateEventData } from "./event.interface";

//* CREATE EVENT
const createEvent = async (eventData: CreateEventData, organizerId: number) => {
  const result = await pool.query(
    `
      INSERT INTO events (
        title,
        description,
        category,
        date,
        location,
        total_seats,
        available_seats,
        price,
        organizer_id
      )
      VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
      RETURNING *
    `,
    [
      eventData.title,
      eventData.description,
      eventData.category,
      eventData.date,
      eventData.location,
      eventData.total_seats,
      eventData.price,
      organizerId,
    ],
  );

  return result.rows[0];
};

//* GET ALL EVENTS
const getAllEvents = async (search?: string) => {
  const result = await pool.query(
    `
      SELECT *
      FROM events
      WHERE
        $1::text IS NULL
        OR title ILIKE '%' || $1 || '%'
        OR description ILIKE '%' || $1 || '%'
      ORDER BY created_at DESC
    `,
    [search || null],
  );

  return result.rows;
};

//* GET SINGLE EVENT
const getSingleEvent = async (eventId: number) => {
  const result = await pool.query(
    `
      SELECT
      events.*,
      json_build_object(
      'id', users.id,
      'name', users.name,
      'email', users.email
        ) AS organizer
      FROM events
      JOIN users
      ON events.organizer_id = users.id
      WHERE events.id = $1;
    `,
    [eventId],
  );

  return result.rows[0] ?? null;
};

//* GET EVENT BY ID (for ownership checks)
const getEventById = async (eventId: number) => {
  const result = await pool.query(`SELECT * FROM events WHERE id = $1`, [
    eventId,
  ]);

  return result.rows[0] ?? null;
};

//* UPDATE EVENT
const updateEvent = async (
  eventId: number,
  eventData: UpdateEventData,
  availableSeats?: number,
) => {
  const fields = Object.keys(eventData) as (keyof UpdateEventData)[];
  const values: unknown[] = [];
  const setClauses: string[] = [];

  fields.forEach((field) => {
    values.push(eventData[field]);
    setClauses.push(`${field} = $${values.length}`);
  });

  if (availableSeats !== undefined) {
    values.push(availableSeats);
    setClauses.push(`available_seats = $${values.length}`);
  }

  values.push(eventId);

  const result = await pool.query(
    `
      UPDATE events
      SET ${setClauses.join(", ")},
      updated_at = CURRENT_TIMESTAMP
      WHERE id = $${values.length}
      RETURNING *
    `,
    values,
  );

  return result.rows[0] ?? null;
};

//* DELETE EVENT
const deleteEvent = async (eventId: number) => {
  const result = await pool.query(
    `DELETE FROM events WHERE id = $1 RETURNING *`,
    [eventId],
  );

  return result.rows[0] ?? null;
};

//* COUNT CONFIRMED TICKETS
const countConfirmedTickets = async (eventId: number) => {
  const result = await pool.query(
    `
      SELECT COALESCE(SUM(tickets_booked), 0) AS sold
      FROM bookings
      WHERE event_id = $1 AND status = 'confirmed'
    `,
    [eventId],
  );

  return Number(result.rows[0].sold);
};

export const eventRepository = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  getEventById,
  updateEvent,
  deleteEvent,
  countConfirmedTickets,
};
