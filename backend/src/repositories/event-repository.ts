import type { Prisma } from "@prisma/client";
import { prisma } from "../db.js";

export const createEvent = (data: Prisma.EventCreateInput) =>
  prisma.event.create({ data });

export const findEventById = (id: string) =>
  prisma.event.findUnique({ where: { id } });

export async function listEvents(
  where: Prisma.EventWhereInput,
  sort: "dateTime" | "name" | "ticketPrice",
  order: "asc" | "desc",
  page: number,
  pageSize: number,
) {
  const [events, totalItems] = await prisma.$transaction([
    prisma.event.findMany({
      where,
      orderBy: { [sort]: order },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.event.count({ where }),
  ]);

  return {
    events,
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages: Math.ceil(totalItems / pageSize),
    },
  };
}

export const deleteEvent = (id: string) =>
  prisma.event.delete({ where: { id } });
