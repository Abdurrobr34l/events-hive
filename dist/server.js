
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/app.ts
import express from "express";
import cors from "cors";

// src/modules/auth/auth.route.ts
import { Router } from "express";

// src/modules/auth/auth.service.ts
import bcrypt from "bcryptjs";

// src/config/db.ts
import { Pool } from "pg";

// src/config/env.ts
import dotenv from "dotenv";
import path from "path";
dotenv.config({
  path: path.join(process.cwd(), ".env")
});
var config = {
  port: Number(process.env.PORT),
  connection_string: process.env.DATABASE_URL,
  secret_credential: process.env.JWT_SECRET,
  jwt_expires_in: process.env.JWT_EXPIRES_IN || "7d"
};
var env_default = config;

// src/config/db.ts
var pool = new Pool({
  connectionString: env_default.connection_string
});
var initializeDatabase = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(20) NOT NULL DEFAULT('attendee') CHECK(role IN ('attendee', 'organizer')),
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
      )
      `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS events (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        category VARCHAR(100) NOT NULL,
        date TIMESTAMPTZ NOT NULL,
        location VARCHAR(255) NOT NULL,
        total_seats INT NOT NULL CHECK(total_seats > 0),
        available_seats INTEGER NOT NULL CHECK(available_seats >= 0 AND available_seats <= total_seats),
        price NUMERIC(10,2) NOT NULL CHECK(price >= 0),
        organizer_id INTEGER NOT NULL REFERENCES users(id),
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
      )
      `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS bookings (
        id SERIAL PRIMARY KEY,
        event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
        attendee_id INT NOT NULL REFERENCES users(id),
        tickets_booked INT NOT NULL CHECK(tickets_booked > 0),
        total_price NUMERIC(10,2) NOT NULL CHECK(total_price >= 0),
        status VARCHAR(20) NOT NULL DEFAULT 'confirmed' CHECK(status IN ('confirmed', 'cancelled')),
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
      )
      `);
    console.log("Database connected successfully!!");
  } catch (error) {
    console.log(error);
    throw error;
  }
};

// src/modules/auth/auth.repository.ts
var findUserByEmail = async (email) => {
  const result = await pool.query(
    `
    SELECT id, name, email, password, role
    FROM users
    WHERE email = $1
    `,
    [email]
  );
  return result.rows[0] ?? null;
};
var createUser = async (userData) => {
  const user = await pool.query(
    `
    INSERT INTO users (name, email, password, role)
    VALUES ($1, $2, $3, $4)
    RETURNING id, name, email, role, created_at, updated_at
    `,
    [userData.name, userData.email, userData.password, userData.role]
  );
  return user.rows[0];
};
var authRepository = {
  findUserByEmail,
  createUser
};

// src/utils/app-error.ts
var AppError = class extends Error {
  statusCode;
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.name = "AppError";
  }
};
var app_error_default = AppError;

// src/modules/auth/auth.service.ts
import jwt from "jsonwebtoken";
var signupUserInDB = async (data) => {
  if (!data || typeof data !== "object") {
    throw new app_error_default("Invalid request body.", 400);
  }
  const conditions = (value) => {
    return typeof value !== "string" || value.trim() === "";
  };
  if (conditions(data.name)) {
    throw new app_error_default("Name cannot be kept empty.", 400);
  }
  if (conditions(data.email)) {
    throw new app_error_default("Email cannot be kept empty.", 400);
  }
  const email = data.email.trim().toLowerCase();
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(email)) {
    throw new app_error_default(
      "Invalid email. Use a valid format (e.g. name@gmail.com).",
      400
    );
  }
  if (conditions(data.password)) {
    throw new app_error_default("Password cannot be kept empty.", 400);
  }
  const isEmailPresent = await authRepository.findUserByEmail(email);
  if (isEmailPresent) {
    throw new app_error_default("Email already registered", 409);
  }
  if (data.role !== void 0 && data.role !== "attendee" && data.role !== "organizer") {
    throw new app_error_default(
      "Invalid role. Only attendee and organizer are allowed.",
      400
    );
  }
  const hashedPassword = await bcrypt.hash(data.password, 10);
  const userData = {
    name: data.name,
    email,
    password: hashedPassword,
    role: data.role ?? "attendee"
  };
  const result = await authRepository.createUser(userData);
  return result;
};
var loginUser = async (data) => {
  if (!data || typeof data !== "object") {
    throw new app_error_default("Invalid request body.", 400);
  }
  if (typeof data.email !== "string" || data.email.trim() === "") {
    throw new app_error_default("Email cannot be empty.", 400);
  }
  const email = data.email.trim().toLowerCase();
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(email)) {
    throw new app_error_default("Invalid email format.", 400);
  }
  if (typeof data.password !== "string" || data.password.trim() === "") {
    throw new app_error_default("Password cannot be empty.", 400);
  }
  const user = await authRepository.findUserByEmail(email);
  if (!user) {
    throw new app_error_default("Invalid email or password.", 401);
  }
  const isPasswordMatched = await bcrypt.compare(data.password, user.password);
  if (!isPasswordMatched) {
    throw new app_error_default("Invalid email or password.", 401);
  }
  const jwtOptions = {
    expiresIn: env_default.jwt_expires_in
  };
  const token = jwt.sign(
    {
      id: user.id,
      role: user.role
    },
    env_default.secret_credential,
    jwtOptions
  );
  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  };
};
var authService = {
  signupUserInDB,
  loginUser
};

// src/utils/response.ts
var successResponse = (res, statusCode, message, data) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data
  });
};
var response_default = successResponse;

// src/modules/auth/auth.controller.ts
var signup = async (req, res) => {
  const result = await authService.signupUserInDB(req.body);
  return response_default(res, 201, "User registered successfully", result);
};
var login = async (req, res) => {
  const result = await authService.loginUser(req.body);
  return response_default(res, 200, "Login successful", result);
};
var authController = {
  signup,
  login
};

// src/modules/auth/auth.route.ts
var router = Router();
router.post("/api/v1/auth/signup", authController.signup);
router.post("/api/v1/auth/login", authController.login);
var authRoute = router;

// src/modules/event/event.route.ts
import { Router as Router2 } from "express";

// src/middleware/auth.middleware.ts
import jwt2 from "jsonwebtoken";
var authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    throw new app_error_default("Authentication token is required.", 401);
  }
  const token = authHeader.toLowerCase().startsWith("bearer ") ? authHeader.slice(7).trim() : authHeader.trim();
  if (!token) {
    throw new app_error_default("Authentication token is required.", 401);
  }
  let decoded;
  try {
    decoded = jwt2.verify(token, env_default.secret_credential);
  } catch {
    throw new app_error_default("Invalid or expired token.", 401);
  }
  if (typeof decoded === "string" || typeof decoded.id !== "number" || decoded.role !== "attendee" && decoded.role !== "organizer") {
    throw new app_error_default("Invalid token payload.", 401);
  }
  const userPayload = {
    id: decoded.id,
    role: decoded.role
  };
  req.user = userPayload;
  return next();
};
var auth_middleware_default = authMiddleware;

// src/middleware/role.middleware.ts
var authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      throw new app_error_default("Authentication required.", 401);
    }
    if (!allowedRoles.includes(req.user.role)) {
      throw new app_error_default(
        "You do not have permission to perform this action.",
        403
      );
    }
    next();
  };
};
var role_middleware_default = authorizeRoles;

// src/modules/event/event.repository.ts
var createEvent = async (eventData, organizerId) => {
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
      organizerId
    ]
  );
  return result.rows[0];
};
var getAllEvents = async (search) => {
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
    [search || null]
  );
  return result.rows;
};
var getSingleEvent = async (eventId) => {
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
    [eventId]
  );
  return result.rows[0] ?? null;
};
var getEventById = async (eventId) => {
  const result = await pool.query(`SELECT * FROM events WHERE id = $1`, [
    eventId
  ]);
  return result.rows[0] ?? null;
};
var updateEvent = async (eventId, eventData, availableSeats) => {
  const fields = Object.keys(eventData);
  const values = [];
  const setClauses = [];
  fields.forEach((field) => {
    values.push(eventData[field]);
    setClauses.push(`${field} = $${values.length}`);
  });
  if (availableSeats !== void 0) {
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
    values
  );
  return result.rows[0] ?? null;
};
var deleteEvent = async (eventId) => {
  const result = await pool.query(
    `DELETE FROM events WHERE id = $1 RETURNING *`,
    [eventId]
  );
  return result.rows[0] ?? null;
};
var countConfirmedTickets = async (eventId) => {
  const result = await pool.query(
    `
      SELECT COALESCE(SUM(tickets_booked), 0) AS sold
      FROM bookings
      WHERE event_id = $1 AND status = 'confirmed'
    `,
    [eventId]
  );
  return Number(result.rows[0].sold);
};
var eventRepository = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  getEventById,
  updateEvent,
  deleteEvent,
  countConfirmedTickets
};

// src/modules/event/event.service.ts
var checkEventId = (eventId) => {
  if (!Number.isInteger(eventId) || eventId <= 0) {
    throw new app_error_default("Invalid event ID.", 400);
  }
};
var createEvent2 = async (eventData, organizerId) => {
  if (!eventData || typeof eventData !== "object" || Array.isArray(eventData)) {
    throw new app_error_default("Invalid request body.", 400);
  }
  const { title, description, category, date, location, total_seats, price } = eventData;
  if (typeof title !== "string" || !title.trim() || typeof description !== "string" || !description.trim() || typeof category !== "string" || !category.trim() || typeof location !== "string" || !location.trim()) {
    throw new app_error_default("All event fields are required.", 400);
  }
  if (!date || isNaN(new Date(date).getTime())) {
    throw new app_error_default("Please provide a valid event date.", 400);
  }
  if (new Date(date) <= /* @__PURE__ */ new Date()) {
    throw new app_error_default("Event date must be in the future.", 400);
  }
  if (!Number.isInteger(total_seats) || total_seats <= 0) {
    throw new app_error_default("Total seats must be a positive integer.", 400);
  }
  if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
    throw new app_error_default("Price must be a valid non-negative number.", 400);
  }
  const event = await eventRepository.createEvent(eventData, organizerId);
  return event;
};
var getAllEvents2 = async (search) => {
  if (search !== void 0 && typeof search !== "string") {
    throw new app_error_default("Search must be a string.", 400);
  }
  const events = await eventRepository.getAllEvents(
    search?.trim() || void 0
  );
  return events;
};
var getSingleEvent2 = async (eventId) => {
  checkEventId(eventId);
  const event = await eventRepository.getSingleEvent(eventId);
  if (!event) {
    throw new app_error_default("Event not found.", 404);
  }
  return event;
};
var updateEvent2 = async (eventId, eventData, organizerId) => {
  checkEventId(eventId);
  if (!eventData || typeof eventData !== "object" || Array.isArray(eventData)) {
    throw new app_error_default("Invalid request body.", 400);
  }
  const existingEvent = await eventRepository.getEventById(eventId);
  if (!existingEvent) {
    throw new app_error_default("Event not found.", 404);
  }
  if (existingEvent.organizer_id !== organizerId) {
    throw new app_error_default("You are not authorized to update this event.", 403);
  }
  const allowedFields = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price"
  ];
  const providedFields = Object.keys(eventData);
  if (providedFields.some((field) => !allowedFields.includes(field))) {
    throw new app_error_default("Invalid event fields provided.", 400);
  }
  if (providedFields.length === 0) {
    throw new app_error_default("Provide at least one field to update.", 400);
  }
  const textFields = ["title", "description", "category", "location"];
  for (const field of textFields) {
    const value = eventData[field];
    if (value !== void 0 && (typeof value !== "string" || !value.trim())) {
      throw new app_error_default(`${field} must be a non-empty string.`, 400);
    }
  }
  if (eventData.date !== void 0) {
    if (isNaN(new Date(eventData.date).getTime())) {
      throw new app_error_default("Please provide a valid event date.", 400);
    }
    if (new Date(eventData.date) <= /* @__PURE__ */ new Date()) {
      throw new app_error_default("Event date must be in the future.", 400);
    }
  }
  let availableSeats;
  if (eventData.total_seats !== void 0) {
    if (!Number.isInteger(eventData.total_seats) || eventData.total_seats <= 0) {
      throw new app_error_default("Total seats must be a positive integer.", 400);
    }
    const soldTickets = await eventRepository.countConfirmedTickets(eventId);
    availableSeats = eventData.total_seats - soldTickets;
    if (availableSeats < 0) {
      throw new app_error_default(
        "Total seats cannot be less than the number of confirmed tickets.",
        400
      );
    }
  }
  if (eventData.price !== void 0 && (!Number.isFinite(eventData.price) || eventData.price < 0)) {
    throw new app_error_default("Price must be a valid non-negative number.", 400);
  }
  const updatedEvent = await eventRepository.updateEvent(
    eventId,
    eventData,
    availableSeats
  );
  return updatedEvent;
};
var deleteEvent2 = async (eventId, organizerId) => {
  checkEventId(eventId);
  const existingEvent = await eventRepository.getEventById(eventId);
  if (!existingEvent) {
    throw new app_error_default("Event not found.", 404);
  }
  if (existingEvent.organizer_id !== organizerId) {
    throw new app_error_default("You are not authorized to delete this event.", 403);
  }
  const soldTickets = await eventRepository.countConfirmedTickets(eventId);
  if (soldTickets > 0) {
    throw new app_error_default("Cannot delete an event with confirmed bookings.", 400);
  }
  const deletedEvent = await eventRepository.deleteEvent(eventId);
  return deletedEvent;
};
var eventService = {
  createEvent: createEvent2,
  getAllEvents: getAllEvents2,
  getSingleEvent: getSingleEvent2,
  updateEvent: updateEvent2,
  deleteEvent: deleteEvent2
};

// src/modules/event/event.controller.ts
var createEvent3 = async (req, res) => {
  const event = await eventService.createEvent(req.body, req.user.id);
  return response_default(res, 201, "Event created successfully", event);
};
var getAllEvents3 = async (req, res) => {
  const search = req.query.search;
  if (search !== void 0 && typeof search !== "string") {
    throw new app_error_default("Search must be a string.", 400);
  }
  const events = await eventService.getAllEvents(search);
  return response_default(res, 200, "Events retrieved successfully", events);
};
var getSingleEvent3 = async (req, res) => {
  const eventId = Number(req.params.id);
  const event = await eventService.getSingleEvent(eventId);
  return response_default(res, 200, "Event retrieved successfully", event);
};
var updateEvent3 = async (req, res) => {
  const eventId = Number(req.params.id);
  const updatedEvent = await eventService.updateEvent(
    eventId,
    req.body,
    req.user.id
  );
  return response_default(res, 200, "Event updated successfully", updatedEvent);
};
var deleteEvent3 = async (req, res) => {
  const eventId = Number(req.params.id);
  await eventService.deleteEvent(eventId, req.user.id);
  return response_default(res, 200, "Event deleted successfully", null);
};
var eventController = {
  createEvent: createEvent3,
  getAllEvents: getAllEvents3,
  getSingleEvent: getSingleEvent3,
  updateEvent: updateEvent3,
  deleteEvent: deleteEvent3
};

// src/modules/event/event.route.ts
var router2 = Router2();
router2.post(
  "/api/v1/events",
  auth_middleware_default,
  role_middleware_default("organizer"),
  eventController.createEvent
);
router2.get("/api/v1/events", eventController.getAllEvents);
router2.get("/api/v1/events/:id", eventController.getSingleEvent);
router2.patch(
  "/api/v1/events/:id",
  auth_middleware_default,
  role_middleware_default("organizer"),
  eventController.updateEvent
);
router2.delete(
  "/api/v1/events/:id",
  auth_middleware_default,
  role_middleware_default("organizer"),
  eventController.deleteEvent
);
var eventsRoute = router2;

// src/modules/booking/booking.route.ts
import { Router as Router3 } from "express";

// src/modules/booking/booking.repository.ts
var createBooking = async (attendeeId, eventId, ticketsBooked) => {
  const connectWithDb = await pool.connect();
  try {
    await connectWithDb.query("BEGIN");
    const eventResult = await connectWithDb.query(
      `SELECT * FROM events
     WHERE id = $1
     FOR UPDATE`,
      [eventId]
    );
    const event = eventResult.rows[0];
    if (!event) {
      throw new app_error_default("Event not found!!", 404);
    }
    if (event.organizer_id === attendeeId) {
      throw new app_error_default("Organizers cannot book their own events.", 403);
    }
    if (new Date(event.date) <= /* @__PURE__ */ new Date()) {
      throw new app_error_default("This event has already passed.", 400);
    }
    if (ticketsBooked > event.available_seats) {
      throw new app_error_default("Not enough seats available.", 400);
    }
    await connectWithDb.query(
      `UPDATE events
      SET available_seats = available_seats - $1,
      updated_at = CURRENT_TIMESTAMP
      WHERE id = $2`,
      [ticketsBooked, eventId]
    );
    const totalPrice = Number(event.price) * ticketsBooked;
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
      [eventId, attendeeId, ticketsBooked, totalPrice, "confirmed"]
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
var getMyBookings = async (attendeeId) => {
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
    [attendeeId]
  );
  return result.rows;
};
var cancelBooking = async (bookingId, attendeeId) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const bookingResult = await client.query(
      `SELECT
         booking.*,
         event.date AS event_date
       FROM bookings booking
       JOIN events event ON booking.event_id = event.id
       WHERE booking.id = $1
       FOR UPDATE OF booking, event`,
      [bookingId]
    );
    const booking = bookingResult.rows[0];
    if (!booking) {
      throw new app_error_default("Booking not found.", 404);
    }
    if (booking.attendee_id !== attendeeId) {
      throw new app_error_default("You cannot cancel this booking.", 403);
    }
    if (booking.status === "cancelled") {
      throw new app_error_default("Booking already cancelled.", 409);
    }
    if (new Date(booking.event_date) <= /* @__PURE__ */ new Date()) {
      throw new app_error_default("Cannot cancel booking after event date.", 400);
    }
    await client.query(
      `UPDATE bookings
       SET status = 'cancelled',
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [bookingId]
    );
    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id]
    );
    const updatedBooking = await client.query(
      `SELECT * FROM bookings WHERE id = $1`,
      [bookingId]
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
var bookingRepository = {
  createBooking,
  getMyBookings,
  cancelBooking
};

// src/modules/booking/booking.service.ts
var createBooking2 = async (attendeeId, bookingData) => {
  if (!bookingData || typeof bookingData !== "object" || Array.isArray(bookingData)) {
    throw new app_error_default("Invalid booking data.", 400);
  }
  const { event_id, tickets_booked } = bookingData;
  if (!Number.isInteger(event_id) || event_id <= 0) {
    throw new app_error_default("Valid event_id is required.", 400);
  }
  if (!Number.isInteger(tickets_booked) || tickets_booked <= 0) {
    throw new app_error_default("tickets_booked must be a positive integer.", 400);
  }
  return bookingRepository.createBooking(attendeeId, event_id, tickets_booked);
};
var getMyBookings2 = async (attendeeId) => {
  return bookingRepository.getMyBookings(attendeeId);
};
var cancelBooking2 = async (bookingId, attendeeId) => {
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    throw new app_error_default("Invalid booking ID.", 400);
  }
  return bookingRepository.cancelBooking(bookingId, attendeeId);
};
var bookingService = {
  createBooking: createBooking2,
  getMyBookings: getMyBookings2,
  cancelBooking: cancelBooking2
};

// src/modules/booking/booking.controller.ts
var createBooking3 = async (req, res) => {
  const booking = await bookingService.createBooking(req.user.id, req.body);
  return response_default(res, 201, "Tickets booked successfully", booking);
};
var getMyBookings3 = async (req, res) => {
  const bookings = await bookingService.getMyBookings(req.user.id);
  return response_default(res, 200, "Bookings retrieved successfully", bookings);
};
var cancelBooking3 = async (req, res) => {
  const bookingId = Number(req.params.id);
  const booking = await bookingService.cancelBooking(bookingId, req.user.id);
  return response_default(res, 200, "Booking cancelled successfully", booking);
};
var bookingController = {
  createBooking: createBooking3,
  getMyBookings: getMyBookings3,
  cancelBooking: cancelBooking3
};

// src/modules/booking/booking.route.ts
var router3 = Router3();
router3.post(
  "/api/v1/bookings",
  auth_middleware_default,
  bookingController.createBooking
);
router3.get("/api/v1/bookings", auth_middleware_default, bookingController.getMyBookings);
router3.patch(
  "/api/v1/bookings/:id/cancel",
  auth_middleware_default,
  bookingController.cancelBooking
);
var bookingRoute = router3;

// src/middleware/error.middleware.ts
var globalErrorHandler = (err, req, res, next) => {
  if (err instanceof app_error_default) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message
    });
  }
  return res.status(500).json({
    success: false,
    message: "Internal Server Error"
  });
};
var error_middleware_default = globalErrorHandler;

// src/app.ts
var app = express();
app.use(cors());
app.use(express.json());
app.get("/", (req, res) => {
  response_default(res, 200, "EventHive API is running!", null);
});
app.use("/", authRoute);
app.use("/", eventsRoute);
app.use("/", bookingRoute);
app.use(error_middleware_default);
var app_default = app;

// src/server.ts
var main = async () => {
  try {
    await initializeDatabase();
    app_default.listen(env_default.port, () => {
      console.log(`Server is running on port: ${env_default.port}`);
    });
  } catch (error) {
    console.error(`Application startup failed: ${error}`);
    process.exit(1);
  }
};
main();
//# sourceMappingURL=server.js.map