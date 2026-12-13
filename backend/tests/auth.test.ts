import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";

describe("POST /api/auth/register", () => {
  it("creates a regular user and never returns the password hash", async () => {
    const response = await request(app).post("/api/auth/register").send({
      name: "Alex Morgan",
      email: "alex@example.com",
      password: "A-strong-password-123",
    });

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({
      name: "Alex Morgan",
      email: "alex@example.com",
      role: "USER",
    });
    expect(response.body.user.passwordHash).toBeUndefined();
    expect(response.body.token).toEqual(expect.any(String));
  });
});
