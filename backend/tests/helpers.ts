import jwt from "jsonwebtoken";
import { config } from "../src/config.js";
import { prisma } from "../src/db.js";

let identityNumber = 0;

type EventOverrides = Partial<{
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  totalSeats: number;
  availableSeats: number;
}>;

export async function createIdentity(role: "USER" | "ADMIN" = "USER") {
  identityNumber += 1;
  const user = await prisma.user.create({
    data: {
      name: "Test User",
      email: `test-${identityNumber}@example.com`,
      passwordHash: "not-used-by-these-tests",
      role,
    },
  });
  const token = jwt.sign({ sub: user.id }, config.jwtSecret, { expiresIn: "1h" });

  return { user, authorization: `Bearer ${token}` };
}

export function eventInput(overrides: Partial<{
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  totalSeats: number;
}> = {}) {
  return {
    eventCode: `EVT-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: "Summer Sounds",
    description: "An evening of live music.",
    venue: "Riverside Hall",
    category: "Music",
    dateTime: new Date(Date.now() + 10 * 86_400_000).toISOString(),
    ticketPrice: 3_550,
    totalSeats: 40,
    ...overrides,
  };
}

export async function createEventRecord(overrides: EventOverrides = {}) {
  const input = eventInput(overrides.eventCode ? { eventCode: overrides.eventCode } : {});
  const totalSeats = overrides.totalSeats ?? input.totalSeats;

  return prisma.event.create({
    data: {
      ...input,
      dateTime: overrides.dateTime ?? new Date(input.dateTime),
      ticketPrice: overrides.ticketPrice ?? input.ticketPrice,
      totalSeats,
      availableSeats: overrides.availableSeats ?? totalSeats,
    },
  });
}

export async function createConfirmedBooking(
  userId: string,
  eventId: string,
  tickets = 1,
) {
  const event = await prisma.event.findUniqueOrThrow({ where: { id: eventId } });
  await prisma.event.update({
    where: { id: eventId },
    data: { availableSeats: { decrement: tickets } },
  });

  return prisma.booking.create({
    data: {
      userId,
      eventId,
      tickets,
      totalPrice: event.ticketPrice * tickets,
    },
  });
}
