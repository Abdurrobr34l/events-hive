import { Router } from "express";
import authMiddleware from "../../middleware/auth.middleware";
import { bookingController } from "./booking.controller";

const router = Router();

//* CREATE BOOKING
router.post(
  "/api/v1/bookings",
  authMiddleware,
  bookingController.createBooking,
);

//* GET MY BOOKINGS
router.get("/api/v1/bookings", authMiddleware, bookingController.getMyBookings);

//* CANCEL BOOKING
router.patch(
  "/api/v1/bookings/:id/cancel",
  authMiddleware,
  bookingController.cancelBooking,
);

export const bookingRoute = router;
