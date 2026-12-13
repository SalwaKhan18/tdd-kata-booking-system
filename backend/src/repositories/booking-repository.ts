import { prisma } from "../db.js";

export const listBookingsForUser = (userId: string) =>
  prisma.booking.findMany({
    where: { userId },
    include: { event: true },
    orderBy: { bookedAt: "desc" },
  });
