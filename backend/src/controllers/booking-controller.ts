import type { Request, Response } from "express";
import { AppError } from "../errors/app-error.js";
import {
  cancelBooking,
  createBooking,
  getUserBookings,
} from "../services/booking-service.js";
import { bookTicketsSchema } from "../validation/bookings.js";

const userIdFrom = (request: Request): string => {
  if (!request.auth) throw new AppError(401, "Authentication required");
  return request.auth.userId;
};

const routeIdFrom = (request: Request): string => {
  const { id } = request.params;
  if (typeof id !== "string") throw new AppError(400, "Invalid record identifier");
  return id;
};

export const book = async (request: Request, response: Response): Promise<void> => {
  const { tickets } = bookTicketsSchema.parse(request.body);
  const booking = await createBooking(userIdFrom(request), routeIdFrom(request), tickets);
  response.status(201).json({ booking });
};

export const listMine = async (request: Request, response: Response): Promise<void> => {
  const bookings = await getUserBookings(userIdFrom(request));
  response.status(200).json({ bookings });
};

export const cancel = async (request: Request, response: Response): Promise<void> => {
  const booking = await cancelBooking(userIdFrom(request), routeIdFrom(request));
  response.status(200).json({ booking });
};
