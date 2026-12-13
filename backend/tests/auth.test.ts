import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db.js";

describe("POST /api/auth/register", () => {
  it("creates a regular user and never returns the password hash", async () => {
    const response = await request(app).post("/api/auth/register").send({
      name: "Alex Morgan",
      email: "alex@example.com",
      password: "A-strong-password-123",
      role: "ADMIN",
    });

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({
      name: "Alex Morgan",
      email: "alex@example.com",
      role: "USER",
    });
    expect(response.body.user.passwordHash).toBeUndefined();
    expect(response.body.token).toEqual(expect.any(String));
    const storedUser = await prisma.user.findUniqueOrThrow({
      where: { email: "alex@example.com" },
    });
    expect(storedUser.passwordHash).not.toBe("A-strong-password-123");
  });

  it("rejects malformed registration input", async () => {
    const response = await request(app).post("/api/auth/register").send({
      name: "",
      email: "not-an-email",
      password: "short",
    });

    expect(response.status).toBe(400);
    expect(await prisma.user.count()).toBe(0);
  });

  it("rejects a duplicate email", async () => {
    const details = {
      name: "Alex Morgan",
      email: "alex@example.com",
      password: "A-strong-password-123",
    };
    await request(app).post("/api/auth/register").send(details);
    const response = await request(app).post("/api/auth/register").send(details);

    expect(response.status).toBe(409);
    expect(await prisma.user.count()).toBe(1);
  });
});

describe("POST /api/auth/login", () => {
  it("authenticates valid credentials without exposing the password hash", async () => {
    const credentials = {
      name: "Alex Morgan",
      email: "alex@example.com",
      password: "A-strong-password-123",
    };
    await request(app).post("/api/auth/register").send(credentials);

    const response = await request(app).post("/api/auth/login").send({
      email: credentials.email,
      password: credentials.password,
    });

    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe(credentials.email);
    expect(response.body.user.passwordHash).toBeUndefined();
    expect(response.body.token).toEqual(expect.any(String));
  });

  it("returns the same unauthorized response for unknown users and wrong passwords", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Alex Morgan",
      email: "alex@example.com",
      password: "A-strong-password-123",
    });

    const wrongPassword = await request(app).post("/api/auth/login").send({
      email: "alex@example.com",
      password: "incorrect-password",
    });
    const unknownUser = await request(app).post("/api/auth/login").send({
      email: "missing@example.com",
      password: "incorrect-password",
    });

    expect(wrongPassword.status).toBe(401);
    expect(unknownUser.status).toBe(401);
    expect(wrongPassword.body).toEqual(unknownUser.body);
  });
});
