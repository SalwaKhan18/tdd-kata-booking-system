import type { Prisma } from "@prisma/client";
import { AppError } from "../errors/app-error.js";
import { prisma } from "../db.js";
import {
  createEvent,
  deleteEvent,
  listEvents,
} from "../repositories/event-repository.js";
import type {
  createEventSchema,
  eventListQuerySchema,
  eventSearchQuerySchema,
  updateEventSchema,
} from "../validation/events.js";
import type { z } from "zod";

type NewEvent = z.infer<typeof createEventSchema>;
type EventUpdate = z.infer<typeof updateEventSchema>;
type ListQuery = z.infer<typeof eventListQuerySchema>;
type SearchQuery = z.infer<typeof eventSearchQuerySchema>;

export const createNewEvent = (input: NewEvent) =>
  createEvent({ ...input, availableSeats: input.totalSeats });

const pageEventResults = (
  where: Prisma.EventWhereInput,
  query: ListQuery,
) => listEvents(where, query.sort, query.order, query.page, query.pageSize);

export const getUpcomingEvents = (query: ListQuery) =>
  pageEventResults({ dateTime: { gt: new Date() } }, query);

export const searchUpcomingEvents = (query: SearchQuery) => {
  const dateTime: Prisma.DateTimeFilter = { gt: new Date() };
  if (query.from) dateTime.gte = query.from;
  if (query.to) dateTime.lte = query.to;

  const where: Prisma.EventWhereInput = { dateTime };
  if (query.name) where.name = { contains: query.name };
  if (query.venue) where.venue = { contains: query.venue };
  if (query.category) where.category = { contains: query.category };

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    where.ticketPrice = {};
    if (query.minPrice !== undefined) where.ticketPrice.gte = query.minPrice;
    if (query.maxPrice !== undefined) where.ticketPrice.lte = query.maxPrice;
  }

  return pageEventResults(where, query);
};

export const updateEvent = async (id: string, input: EventUpdate) => {
  return prisma.$transaction(async (transaction) => {
    const current = await transaction.event.findUnique({ where: { id } });
    if (!current) throw new AppError(404, "Event not found");

    if (input.totalSeats === undefined) {
      return transaction.event.update({ where: { id }, data: input });
    }

    const usedSeats = current.totalSeats - current.availableSeats;
    if (input.totalSeats < usedSeats) {
      throw new AppError(400, "Total seats cannot be less than seats already booked");
    }

    const { totalSeats, ...details } = input;
    const updated = await transaction.event.updateMany({
      where: {
        id,
        totalSeats: current.totalSeats,
        availableSeats: current.availableSeats,
      },
      data: {
        ...details,
        totalSeats,
        availableSeats: totalSeats - usedSeats,
      },
    });

    if (updated.count !== 1) {
      throw new AppError(409, "Event inventory changed; retry the update");
    }

    return transaction.event.findUniqueOrThrow({ where: { id } });
  });
};

export const addEventSeats = async (id: string, seats: number) => {
  return prisma.$transaction(async (transaction) => {
    const event = await transaction.event.findUnique({ where: { id } });
    if (!event) throw new AppError(404, "Event not found");
    if (event.totalSeats + seats > 1_000_000) {
      throw new AppError(400, "Total event capacity cannot exceed 1,000,000 seats");
    }

    return transaction.event.update({
      where: { id },
      data: {
        totalSeats: { increment: seats },
        availableSeats: { increment: seats },
      },
    });
  });
};

export const removeEvent = (id: string) => deleteEvent(id);
