import { Prisma } from "@prisma/client";
import { AppError } from "../errors/app-error.js";
import { prisma } from "../db.js";
import { listBookingsForUser } from "../repositories/booking-repository.js";

const isWriteConflict = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  ["P1008", "P2028", "P2034"].includes(error.code);

const translateWriteConflict = (error: unknown): never => {
  if (isWriteConflict(error)) {
    throw new AppError(409, "The booking changed concurrently; please retry");
  }
  throw error;
};

export async function createBooking(userId: string, eventId: string, tickets: number) {
  try {
    return await prisma.$transaction(async (transaction) => {
      const event = await transaction.event.findUnique({ where: { id: eventId } });
      if (!event) throw new AppError(404, "Event not found");
      if (event.dateTime <= new Date()) {
        throw new AppError(400, "Past events cannot be booked");
      }

      const reserved = await transaction.event.updateMany({
        where: {
          id: eventId,
          dateTime: { gt: new Date() },
          availableSeats: { gte: tickets },
        },
        data: { availableSeats: { decrement: tickets } },
      });

      if (reserved.count !== 1) {
        throw new AppError(409, "Not enough seats are available");
      }

      const totalPrice = event.ticketPrice * tickets;
      if (!Number.isSafeInteger(totalPrice) || totalPrice > 2_147_483_647) {
        throw new AppError(400, "The total booking price is too large");
      }

      return transaction.booking.create({
        data: { userId, eventId, tickets, totalPrice },
        include: { event: true },
      });
    });
  } catch (error) {
    translateWriteConflict(error);
  }
}

export async function cancelBooking(userId: string, bookingId: string) {
  try {
    return await prisma.$transaction(async (transaction) => {
      const booking = await transaction.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });
      if (!booking) throw new AppError(404, "Booking not found");
      if (booking.userId !== userId) throw new AppError(403, "You cannot cancel this booking");
      if (booking.status !== "CONFIRMED") {
        throw new AppError(409, "This booking has already been cancelled");
      }
      if (booking.event.dateTime <= new Date()) {
        throw new AppError(400, "Bookings cannot be cancelled after an event starts");
      }

      const cancelled = await transaction.booking.updateMany({
        where: {
          id: bookingId,
          userId,
          status: "CONFIRMED",
        },
        data: { status: "CANCELLED" },
      });

      if (cancelled.count !== 1) {
        throw new AppError(409, "This booking has already been cancelled");
      }

      await transaction.event.update({
        where: { id: booking.eventId },
        data: { availableSeats: { increment: booking.tickets } },
      });

      return transaction.booking.findUniqueOrThrow({
        where: { id: bookingId },
        include: { event: true },
      });
    });
  } catch (error) {
    translateWriteConflict(error);
  }
}

export const getUserBookings = (userId: string) => listBookingsForUser(userId);
