import { Router } from "express";
import authMiddleware from "../../middleware/auth.middleware";
import authorizeRoles from "../../middleware/role.middleware";
import { eventController } from "./event.controller";

const router = Router();

//* CREATE EVENT - Organizer only
router.post(
  "/api/v1/events",
  authMiddleware,
  authorizeRoles("organizer"),
  eventController.createEvent,
);

//* GET ALL EVENTS - Public
router.get("/api/v1/events", eventController.getAllEvents);

//* GET SINGLE EVENT - Public
router.get("/api/v1/events/:id", eventController.getSingleEvent);

//* UPDATE EVENT - Organizer only
router.patch(
  "/api/v1/events/:id",
  authMiddleware,
  authorizeRoles("organizer"),
  eventController.updateEvent,
);

//* DELETE EVENT - Organizer only
router.delete(
  "/api/v1/events/:id",
  authMiddleware,
  authorizeRoles("organizer"),
  eventController.deleteEvent,
);

export const eventsRoute = router;
