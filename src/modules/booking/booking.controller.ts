import type { Request, Response } from "express";
import successResponse from "../../utils/response";
import { bookingService } from "./booking.service";

//* CREATE BOOKING
const createBooking = async (req: Request, res: Response) => {
  const booking = await bookingService.createBooking(req.user!.id, req.body);

  return successResponse(res, 201, "Tickets booked successfully", booking);
};

//* GET MY BOOKINGS
const getMyBookings = async (req: Request, res: Response) => {
  const bookings = await bookingService.getMyBookings(req.user!.id);

  return successResponse(res, 200, "Bookings retrieved successfully", bookings);
};

//* CANCEL BOOKING
const cancelBooking = async (req: Request, res: Response) => {
  const bookingId = Number(req.params.id);

  const booking = await bookingService.cancelBooking(bookingId, req.user!.id);

  return successResponse(res, 200, "Booking cancelled successfully", booking);
};

export const bookingController = {
  createBooking,
  getMyBookings,
  cancelBooking,
};
