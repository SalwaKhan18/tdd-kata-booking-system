import { Prisma } from "@prisma/client";
import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { AppError } from "../errors/app-error.js";

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof AppError) {
    response.status(error.status).json({ error: error.message });
    return;
  }

  if (error instanceof ZodError) {
    response.status(400).json({ error: error.issues[0]?.message ?? "Invalid request" });
    return;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    response.status(409).json({ error: "A record with these details already exists" });
    return;
  }

  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    ["P2003", "P2014"].includes(error.code)
  ) {
    response.status(409).json({ error: "This record is referenced by existing data" });
    return;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
    response.status(404).json({ error: "Record not found" });
    return;
  }

  console.error(error);
  response.status(500).json({ error: "An unexpected error occurred" });
};
