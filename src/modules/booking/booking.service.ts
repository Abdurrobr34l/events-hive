import AppError from "../../utils/app-error";
import type { CreateBookingData } from "./booking.interface";
import { bookingRepository } from "./booking.repository";

//* CREATE BOOKING
const createBooking = async (
  attendeeId: number,
  bookingData: CreateBookingData,
) => {
  if (!bookingData || typeof bookingData !== "object" || Array.isArray(bookingData)) {
    throw new AppError("Invalid booking data.", 400);
  }

  const { event_id, tickets_booked } = bookingData;

  if (!Number.isInteger(event_id) || event_id <= 0) {
    throw new AppError("Valid event_id is required.", 400);
  }

  if (!Number.isInteger(tickets_booked) || tickets_booked <= 0) {
    throw new AppError("tickets_booked must be a positive integer.", 400);
  }

  return bookingRepository.createBooking(attendeeId, event_id, tickets_booked);
};

//* GET MY BOOKINGS
const getMyBookings = async (attendeeId: number) => {
  return bookingRepository.getMyBookings(attendeeId);
};

//* CANCEL BOOKING
const cancelBooking = async (bookingId: number, attendeeId: number) => {
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    throw new AppError("Invalid booking ID.", 400);
  }

  return bookingRepository.cancelBooking(bookingId, attendeeId);
};

export const bookingService = {
  createBooking,
  getMyBookings,
  cancelBooking,
};
