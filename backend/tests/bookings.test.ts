import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db.js";
import {
  createConfirmedBooking,
  createEventRecord,
  createIdentity,
} from "./helpers.js";

describe("POST /api/events/:id/book", () => {
  it("books multiple tickets, records the total and reduces availability", async () => {
    const identity = await createIdentity();
    const event = await createEventRecord({ ticketPrice: 3_550, totalSeats: 10 });

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set("Authorization", identity.authorization)
      .send({ tickets: 3 });

    expect(response.status).toBe(201);
    expect(response.body.booking).toMatchObject({
      userId: identity.user.id,
      eventId: event.id,
      tickets: 3,
      totalPrice: 10_650,
      status: "CONFIRMED",
    });
    expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).availableSeats)
      .toBe(7);
  });

  it("rejects non-positive, fractional and excessive ticket counts without changing seats", async () => {
    const identity = await createIdentity();
    const event = await createEventRecord({ totalSeats: 2, availableSeats: 2 });

    for (const tickets of [0, -1, 1.5, 3]) {
      const response = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set("Authorization", identity.authorization)
        .send({ tickets });
      expect([400, 409]).toContain(response.status);
    }

    expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).availableSeats)
      .toBe(2);
    expect(await prisma.booking.count()).toBe(0);
  });

  it("rejects sold-out and past events without changing availability", async () => {
    const identity = await createIdentity();
    const soldOut = await createEventRecord({ totalSeats: 2, availableSeats: 0 });
    const past = await createEventRecord({
      eventCode: "PAST-BOOKING",
      totalSeats: 2,
      availableSeats: 2,
      dateTime: new Date(Date.now() - 60_000),
    });

    const fullResponse = await request(app)
      .post(`/api/events/${soldOut.id}/book`)
      .set("Authorization", identity.authorization)
      .send({ tickets: 1 });
    const pastResponse = await request(app)
      .post(`/api/events/${past.id}/book`)
      .set("Authorization", identity.authorization)
      .send({ tickets: 1 });

    expect(fullResponse.status).toBe(409);
    expect(pastResponse.status).toBe(400);
    expect((await prisma.event.findUniqueOrThrow({ where: { id: soldOut.id } })).availableSeats)
      .toBe(0);
    expect((await prisma.event.findUniqueOrThrow({ where: { id: past.id } })).availableSeats)
      .toBe(2);
  });

  it("does not oversell when two users book the last seat concurrently", async () => {
    const firstUser = await createIdentity();
    const secondUser = await createIdentity();
    const event = await createEventRecord({ totalSeats: 1, availableSeats: 1 });

    const responses = await Promise.all([
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set("Authorization", firstUser.authorization)
        .send({ tickets: 1 }),
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set("Authorization", secondUser.authorization)
        .send({ tickets: 1 }),
    ]);

    expect(responses.map(({ status }) => status).sort()).toEqual([201, 409]);
    expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).availableSeats)
      .toBe(0);
    expect(await prisma.booking.count({ where: { eventId: event.id } })).toBe(1);
  });
});

describe("GET /api/bookings/me", () => {
  it("returns only the authenticated user's bookings with event details", async () => {
    const firstUser = await createIdentity();
    const secondUser = await createIdentity();
    const event = await createEventRecord();
    await createConfirmedBooking(firstUser.user.id, event.id);
    await createConfirmedBooking(secondUser.user.id, event.id);

    const response = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", firstUser.authorization);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(1);
    expect(response.body.bookings[0]).toMatchObject({
      userId: firstUser.user.id,
      event: { id: event.id, name: event.name },
    });
  });
});

describe("POST /api/bookings/:id/cancel", () => {
  it("allows only the booking owner to cancel", async () => {
    const owner = await createIdentity();
    const otherUser = await createIdentity();
    const event = await createEventRecord({ totalSeats: 5 });
    const booking = await createConfirmedBooking(owner.user.id, event.id);

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set("Authorization", otherUser.authorization);

    expect(response.status).toBe(403);
    expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).availableSeats)
      .toBe(4);
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } })).status)
      .toBe("CONFIRMED");
  });

  it("restores seats once, marks the booking cancelled and preserves history", async () => {
    const owner = await createIdentity();
    const event = await createEventRecord({ totalSeats: 5 });
    const booking = await createConfirmedBooking(owner.user.id, event.id, 2);

    const cancelled = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set("Authorization", owner.authorization);
    const repeated = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set("Authorization", owner.authorization);

    expect(cancelled.status).toBe(200);
    expect(cancelled.body.booking.status).toBe("CANCELLED");
    expect(repeated.status).toBe(409);
    expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).availableSeats)
      .toBe(5);
    expect(await prisma.booking.count({ where: { id: booking.id } })).toBe(1);
  });

  it("rejects cancellation after the event starts", async () => {
    const owner = await createIdentity();
    const event = await createEventRecord({
      eventCode: "PAST-CANCEL",
      totalSeats: 5,
      dateTime: new Date(Date.now() - 60_000),
    });
    const booking = await createConfirmedBooking(owner.user.id, event.id);

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set("Authorization", owner.authorization);

    expect(response.status).toBe(400);
    expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).availableSeats)
      .toBe(4);
  });

  it("restores seats only once when two cancellation requests race", async () => {
    const owner = await createIdentity();
    const event = await createEventRecord({ totalSeats: 5 });
    const booking = await createConfirmedBooking(owner.user.id, event.id, 2);

    const responses = await Promise.all([
      request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set("Authorization", owner.authorization),
      request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set("Authorization", owner.authorization),
    ]);

    expect(responses.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).availableSeats)
      .toBe(5);
  });
});
