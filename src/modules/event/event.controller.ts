import type { Request, Response } from "express";
import { eventService } from "./event.service";
import successResponse from "../../utils/response";
import AppError from "../../utils/app-error";

const createEvent = async (req: Request, res: Response) => {
  const event = await eventService.createEvent(req.body, req.user!.id);

  return successResponse(res, 201, "Event created successfully", event);
};

const getAllEvents = async (req: Request, res: Response) => {
  const search = req.query.search;

  if (search !== undefined && typeof search !== "string") {
    throw new AppError("Search must be a string.", 400);
  }

  const events = await eventService.getAllEvents(search);

  return successResponse(res, 200, "Events retrieved successfully", events);
};

const getSingleEvent = async (req: Request, res: Response) => {
  const eventId = Number(req.params.id);

  const event = await eventService.getSingleEvent(eventId);

  return successResponse(res, 200, "Event retrieved successfully", event);
};

const updateEvent = async (req: Request, res: Response) => {
  const eventId = Number(req.params.id);

  const updatedEvent = await eventService.updateEvent(
    eventId,
    req.body,
    req.user!.id,
  );

  return successResponse(res, 200, "Event updated successfully", updatedEvent);
};

const deleteEvent = async (req: Request, res: Response) => {
  const eventId = Number(req.params.id);

  await eventService.deleteEvent(eventId, req.user!.id);

  return successResponse(res, 200, "Event deleted successfully", null);
};

export const eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};
