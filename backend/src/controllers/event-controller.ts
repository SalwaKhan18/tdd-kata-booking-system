import type { Request, Response } from "express";
import {
  addEventSeats,
  createNewEvent,
  getUpcomingEvents,
  removeEvent,
  searchUpcomingEvents,
  updateEvent,
} from "../services/event-service.js";
import {
  addSeatsSchema,
  createEventSchema,
  eventListQuerySchema,
  eventSearchQuerySchema,
  updateEventSchema,
} from "../validation/events.js";
import { AppError } from "../errors/app-error.js";

const eventIdFrom = (request: Request): string => {
  const { id } = request.params;
  if (typeof id !== "string") throw new AppError(400, "Invalid event identifier");
  return id;
};

export const create = async (request: Request, response: Response): Promise<void> => {
  const event = await createNewEvent(createEventSchema.parse(request.body));
  response.status(201).json({ event });
};

export const list = async (request: Request, response: Response): Promise<void> => {
  const result = await getUpcomingEvents(eventListQuerySchema.parse(request.query));
  response.status(200).json(result);
};

export const search = async (request: Request, response: Response): Promise<void> => {
  const result = await searchUpcomingEvents(eventSearchQuerySchema.parse(request.query));
  response.status(200).json(result);
};

export const update = async (request: Request, response: Response): Promise<void> => {
  const event = await updateEvent(eventIdFrom(request), updateEventSchema.parse(request.body));
  response.status(200).json({ event });
};

export const remove = async (request: Request, response: Response): Promise<void> => {
  await removeEvent(eventIdFrom(request));
  response.status(204).end();
};

export const addSeats = async (request: Request, response: Response): Promise<void> => {
  const { seats } = addSeatsSchema.parse(request.body);
  const event = await addEventSeats(eventIdFrom(request), seats);
  response.status(200).json({ event });
};
