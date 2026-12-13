import { afterAll, beforeEach } from "vitest";

process.env.DATABASE_URL = "file:./test.db";
process.env.JWT_SECRET = "test-secret-that-is-long-enough-for-jwt-signing";

beforeEach(async () => {
  const { prisma } = await import("../src/db.js");
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  const { prisma } = await import("../src/db.js");
  await prisma.$disconnect();
});
