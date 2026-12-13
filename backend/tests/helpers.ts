import jwt from "jsonwebtoken";
import { config } from "../src/config.js";
import { prisma } from "../src/db.js";

let identityNumber = 0;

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

export function eventInput(overrides: Record<string, unknown> = {}) {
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
