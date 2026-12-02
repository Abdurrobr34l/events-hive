import AppError from "../../utils/app-error";
import type { CreateEventData, UpdateEventData } from "./event.interface";
import { eventRepository } from "./event.repository";

const checkEventId = (eventId: number) => {
  if (!Number.isInteger(eventId) || eventId <= 0) {
    throw new AppError("Invalid event ID.", 400);
  }
};

//* CREATE EVENT
const createEvent = async (eventData: CreateEventData, organizerId: number) => {
  if (!eventData || typeof eventData !== "object" || Array.isArray(eventData)) {
    throw new AppError("Invalid request body.", 400);
  }
  const { title, description, category, date, location, total_seats, price } =
    eventData;

  //? Checking Event Field
  if (
    typeof title !== "string" ||
    !title.trim() ||
    typeof description !== "string" ||
    !description.trim() ||
    typeof category !== "string" ||
    !category.trim() ||
    typeof location !== "string" ||
    !location.trim()
  ) {
    throw new AppError("All event fields are required.", 400);
  }
  //? Checking Date
  if (!date || isNaN(new Date(date).getTime())) {
    throw new AppError("Please provide a valid event date.", 400);
  }
  if (new Date(date) <= new Date()) {
    throw new AppError("Event date must be in the future.", 400);
  }
  //? Checking Seat Count
  if (!Number.isInteger(total_seats) || total_seats <= 0) {
    throw new AppError("Total seats must be a positive integer.", 400);
  }
  //? Checking Price
  if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
    throw new AppError("Price must be a valid non-negative number.", 400);
  }

  const event = await eventRepository.createEvent(eventData, organizerId);

  return event;
};

//* GET ALL EVENTS
const getAllEvents = async (search?: string) => {
  if (search !== undefined && typeof search !== "string") {
    throw new AppError("Search must be a string.", 400);
  }
  const events = await eventRepository.getAllEvents(
    search?.trim() || undefined,
  );

  return events;
};

//* GET SINGLE EVENT
const getSingleEvent = async (eventId: number) => {
  checkEventId(eventId);

  const event = await eventRepository.getSingleEvent(eventId);

  if (!event) {
    throw new AppError("Event not found.", 404);
  }

  return event;
};

//* UPDATE EVENT
const updateEvent = async (
  eventId: number,
  eventData: UpdateEventData,
  organizerId: number,
) => {
  checkEventId(eventId);
  if (!eventData || typeof eventData !== "object" || Array.isArray(eventData)) {
    throw new AppError("Invalid request body.", 400);
  }

  //?  Check whether the event exists
  const existingEvent = await eventRepository.getEventById(eventId);

  if (!existingEvent) {
    throw new AppError("Event not found.", 404);
  }

  //? Check event ownership
  if (existingEvent.organizer_id !== organizerId) {
    throw new AppError("You are not authorized to update this event.", 403);
  }

  //? Allow only these fields to be updated
  const allowedFields = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price",
  ];

  const providedFields = Object.keys(eventData);

  if (providedFields.some((field) => !allowedFields.includes(field))) {
    throw new AppError("Invalid event fields provided.", 400);
  }

  //? At least one field must be provided
  if (providedFields.length === 0) {
    throw new AppError("Provide at least one field to update.", 400);
  }

  //? Validate provided text fields
  const textFields = ["title", "description", "category", "location"] as const;

  for (const field of textFields) {
    const value = eventData[field];

    if (value !== undefined && (typeof value !== "string" || !value.trim())) {
      throw new AppError(`${field} must be a non-empty string.`, 400);
    }
  }

  //? Validate date if provided
  if (eventData.date !== undefined) {
    if (isNaN(new Date(eventData.date).getTime())) {
      throw new AppError("Please provide a valid event date.", 400);
    }
    if (new Date(eventData.date) <= new Date()) {
      throw new AppError("Event date must be in the future.", 400);
    }
  }

  //? Validate total seats if provided
  let availableSeats: number | undefined;

  if (eventData.total_seats !== undefined) {
    if (
      !Number.isInteger(eventData.total_seats) ||
      eventData.total_seats <= 0
    ) {
      throw new AppError("Total seats must be a positive integer.", 400);
    }

    const soldTickets = await eventRepository.countConfirmedTickets(eventId);

    availableSeats = eventData.total_seats - soldTickets;

    if (availableSeats < 0) {
      throw new AppError(
        "Total seats cannot be less than the number of confirmed tickets.",
        400,
      );
    }
  }

  //? Validate price if provided
  if (
    eventData.price !== undefined &&
    (!Number.isFinite(eventData.price) || eventData.price < 0)
  ) {
    throw new AppError("Price must be a valid non-negative number.", 400);
  }

  const updatedEvent = await eventRepository.updateEvent(
    eventId,
    eventData,
    availableSeats,
  );

  return updatedEvent;
};

//* DELETE EVENT
const deleteEvent = async (eventId: number, organizerId: number) => {
  checkEventId(eventId);

  //? Check whether the event exists
  const existingEvent = await eventRepository.getEventById(eventId);

  if (!existingEvent) {
    throw new AppError("Event not found.", 404);
  }

  //? Check event ownership
  if (existingEvent.organizer_id !== organizerId) {
    throw new AppError("You are not authorized to delete this event.", 403);
  }

  //? Check confirmed bookings
  const soldTickets = await eventRepository.countConfirmedTickets(eventId);

  if (soldTickets > 0) {
    throw new AppError("Cannot delete an event with confirmed bookings.", 400);
  }

  const deletedEvent = await eventRepository.deleteEvent(eventId);

  return deletedEvent;
};

export const eventService = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};
