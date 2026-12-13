import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db.js";
import { createIdentity, eventInput } from "./helpers.js";

describe("event access and administration", () => {
  it("requires a valid JWT to list events", async () => {
    const missing = await request(app).get("/api/events");
    const invalid = await request(app)
      .get("/api/events")
      .set("Authorization", "Bearer invalid.token.value");

    expect(missing.status).toBe(401);
    expect(invalid.status).toBe(401);
  });

  it("allows admins to create events but rejects regular users", async () => {
    const user = await createIdentity();
    const denied = await request(app)
      .post("/api/events")
      .set("Authorization", user.authorization)
      .send(eventInput());

    expect(denied.status).toBe(403);

    const admin = await createIdentity("ADMIN");
    const created = await request(app)
      .post("/api/events")
      .set("Authorization", admin.authorization)
      .send(eventInput());

    expect(created.status).toBe(201);
    expect(created.body.event).toMatchObject({
      name: "Summer Sounds",
      ticketPrice: 3_550,
      totalSeats: 40,
      availableSeats: 40,
    });
  });

  it("rejects duplicate event codes and invalid event input", async () => {
    const admin = await createIdentity("ADMIN");
    const event = eventInput({ eventCode: "DUPLICATE" });
    const first = await request(app)
      .post("/api/events")
      .set("Authorization", admin.authorization)
      .send(event);
    const duplicate = await request(app)
      .post("/api/events")
      .set("Authorization", admin.authorization)
      .send(event);
    const invalid = await request(app)
      .post("/api/events")
      .set("Authorization", admin.authorization)
      .send({ ...eventInput(), ticketPrice: -1 });

    expect(first.status).toBe(201);
    expect(duplicate.status).toBe(409);
    expect(invalid.status).toBe(400);
  });

  it("allows admins to update event details and add seats consistently", async () => {
    const admin = await createIdentity("ADMIN");
    const created = await request(app)
      .post("/api/events")
      .set("Authorization", admin.authorization)
      .send(eventInput({ eventCode: "CAPACITY" }));
    expect(created.status).toBe(201);
    const updated = await request(app)
      .put(`/api/events/${created.body.event.id}`)
      .set("Authorization", admin.authorization)
      .send({ name: "Updated Summer Sounds" });
    const expanded = await request(app)
      .post(`/api/events/${created.body.event.id}/add-seats`)
      .set("Authorization", admin.authorization)
      .send({ seats: 5 });

    expect(updated.status).toBe(200);
    expect(updated.body.event.name).toBe("Updated Summer Sounds");
    expect(expanded.status).toBe(200);
    expect(expanded.body.event).toMatchObject({ totalSeats: 45, availableSeats: 45 });
  });

  it("rejects event administration by users and preserves events with booking history", async () => {
    const admin = await createIdentity("ADMIN");
    const user = await createIdentity();
    const created = await request(app)
      .post("/api/events")
      .set("Authorization", admin.authorization)
      .send(eventInput({ eventCode: "BOOKED-EVENT" }));
    expect(created.status).toBe(201);
    const id = created.body.event.id as string;
    const update = await request(app)
      .put(`/api/events/${id}`)
      .set("Authorization", user.authorization)
      .send({ name: "Not Allowed" });
    const addSeats = await request(app)
      .post(`/api/events/${id}/add-seats`)
      .set("Authorization", user.authorization)
      .send({ seats: 5 });
    const deletion = await request(app)
      .delete(`/api/events/${id}`)
      .set("Authorization", user.authorization);

    expect(update.status).toBe(403);
    expect(addSeats.status).toBe(403);
    expect(deletion.status).toBe(403);

    await prisma.booking.create({
      data: {
        userId: user.user.id,
        eventId: id,
        tickets: 1,
        totalPrice: 3_550,
      },
    });
    const rejectedDelete = await request(app)
      .delete(`/api/events/${id}`)
      .set("Authorization", admin.authorization);

    expect(rejectedDelete.status).toBe(409);
    expect(await prisma.booking.count({ where: { eventId: id } })).toBe(1);
  });

  it("lists only upcoming events with sorting and pagination", async () => {
    const identity = await createIdentity();
    const now = new Date();
    await prisma.event.createMany({
      data: [
        {
          ...eventInput({ eventCode: "LATER", name: "Later Show" }),
          dateTime: new Date(now.getTime() + 20 * 86_400_000),
          availableSeats: 40,
        },
        {
          ...eventInput({ eventCode: "SOONER", name: "Sooner Show" }),
          dateTime: new Date(now.getTime() + 10 * 86_400_000),
          availableSeats: 40,
        },
        {
          ...eventInput({ eventCode: "PAST", name: "Past Show" }),
          dateTime: new Date(now.getTime() - 86_400_000),
          availableSeats: 40,
        },
      ],
    });

    const response = await request(app)
      .get("/api/events?page=1&pageSize=1&sort=dateTime&order=asc")
      .set("Authorization", identity.authorization);

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].name).toBe("Sooner Show");
    expect(response.body.pagination).toMatchObject({ page: 1, pageSize: 1, totalItems: 2 });
  });

  it("combines text, category, date and price filters", async () => {
    const identity = await createIdentity();
    const matchDate = new Date(Date.now() + 12 * 86_400_000);
    await prisma.event.create({
      data: {
        ...eventInput({
          eventCode: "JAZZ-MATCH",
          name: "Jazz by the River",
          venue: "Riverside Hall",
          category: "Music",
          ticketPrice: 4_000,
        }),
        dateTime: matchDate,
        availableSeats: 40,
      },
    });
    await prisma.event.create({
      data: {
        ...eventInput({
          eventCode: "JAZZ-PRICE",
          name: "Jazz in the Park",
          venue: "Central Park",
          category: "Music",
          ticketPrice: 9_000,
        }),
        dateTime: matchDate,
        availableSeats: 40,
      },
    });

    const from = new Date(Date.now() + 5 * 86_400_000).toISOString();
    const to = new Date(Date.now() + 20 * 86_400_000).toISOString();
    const response = await request(app)
      .get(`/api/events/search?name=Jazz&venue=Riverside&category=Music&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&minPrice=3000&maxPrice=5000`)
      .set("Authorization", identity.authorization);

    expect(response.status).toBe(200);
    expect(response.body.events.map((event: { eventCode: string }) => event.eventCode))
      .toEqual(["JAZZ-MATCH"]);
  });
});
