import "dotenv/config";
import bcrypt from "bcrypt";
import { z } from "zod";
import { prisma } from "../src/db.js";

const adminSchema = z.object({
  ADMIN_NAME: z.string().trim().min(2).max(80),
  ADMIN_EMAIL: z.string().trim().email().transform((value) => value.toLowerCase()),
  ADMIN_PASSWORD: z.string().min(12).refine(
    (value) => Buffer.byteLength(value, "utf8") <= 72,
    "ADMIN_PASSWORD cannot exceed 72 bytes",
  ),
});

const eventSeeds = [
  {
    eventCode: "GATHER-JAZZ-01",
    name: "Jazz in the Courtyard",
    description: "An open-air evening with a live quartet, warm lights, and local bites.",
    venue: "The Foundry Courtyard",
    category: "Music",
    daysFromNow: 18,
    ticketPrice: 3_200,
    totalSeats: 120,
  },
  {
    eventCode: "GATHER-FOOD-01",
    name: "The Neighborhood Table",
    description: "A family-style supper celebrating the cooks and growers of our city.",
    venue: "Marlowe Market Hall",
    category: "Food",
    daysFromNow: 25,
    ticketPrice: 5_800,
    totalSeats: 64,
  },
  {
    eventCode: "GATHER-ART-01",
    name: "Prints After Dark",
    description: "Meet independent artists, explore the presses, and make a print of your own.",
    venue: "Southside Print Studio",
    category: "Arts",
    daysFromNow: 32,
    ticketPrice: 2_400,
    totalSeats: 48,
  },
  {
    eventCode: "GATHER-TECH-01",
    name: "Small Ideas, Big Impact",
    description: "Short talks and thoughtful conversations with people building better tools.",
    venue: "Civic Works Auditorium",
    category: "Technology",
    daysFromNow: 40,
    ticketPrice: 1_800,
    totalSeats: 180,
  },
  {
    eventCode: "GATHER-WELL-01",
    name: "Sunday Slowdown",
    description: "A gentle morning of movement, breathwork, and coffee in the garden.",
    venue: "Willow House Garden",
    category: "Wellness",
    daysFromNow: 47,
    ticketPrice: 2_000,
    totalSeats: 36,
  },
];

async function seedAdmin() {
  const values = {
    ADMIN_NAME: process.env.ADMIN_NAME,
    ADMIN_EMAIL: process.env.ADMIN_EMAIL,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
  };
  const configured = Object.values(values).some((value) => Boolean(value));

  if (!configured) {
    console.info("Admin seed skipped; set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD to create one.");
    return;
  }

  const admin = adminSchema.parse(values);
  const passwordHash = await bcrypt.hash(admin.ADMIN_PASSWORD, 12);
  await prisma.user.upsert({
    where: { email: admin.ADMIN_EMAIL },
    create: {
      name: admin.ADMIN_NAME,
      email: admin.ADMIN_EMAIL,
      passwordHash,
      role: "ADMIN",
    },
    update: {
      name: admin.ADMIN_NAME,
      passwordHash,
      role: "ADMIN",
    },
  });
  console.info(`Admin account seeded: ${admin.ADMIN_EMAIL}`);
}

async function seedEvents() {
  for (const event of eventSeeds) {
    const dateTime = new Date(Date.now() + event.daysFromNow * 86_400_000);
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      create: {
        eventCode: event.eventCode,
        name: event.name,
        description: event.description,
        venue: event.venue,
        category: event.category,
        dateTime,
        ticketPrice: event.ticketPrice,
        totalSeats: event.totalSeats,
        availableSeats: event.totalSeats,
      },
      update: {
        name: event.name,
        description: event.description,
        venue: event.venue,
        category: event.category,
        dateTime,
        ticketPrice: event.ticketPrice,
      },
    });
  }
  console.info(`Seeded ${eventSeeds.length} development events.`);
}

try {
  await seedAdmin();
  await seedEvents();
} finally {
  await prisma.$disconnect();
}
