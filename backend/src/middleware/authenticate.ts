import jwt, { type JwtPayload } from "jsonwebtoken";
import type { RequestHandler } from "express";
import { config } from "../config.js";
import { AppError } from "../errors/app-error.js";
import { prisma } from "../db.js";
import { asyncHandler } from "./async-handler.js";

declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: string;
        role: string;
      };
    }
  }
}

export const authenticate: RequestHandler = asyncHandler(async (request, _response, next) => {
  const authorization = request.header("authorization");
  const [scheme, token] = authorization?.split(" ") ?? [];

  if (scheme !== "Bearer" || !token) {
    next(new AppError(401, "Authentication required"));
    return;
  }

  let payload: JwtPayload;
  try {
    const verified = jwt.verify(token, config.jwtSecret);
    if (typeof verified === "string" || typeof verified.sub !== "string") {
      throw new Error("Invalid token claims");
    }
    payload = verified;
  } catch {
    next(new AppError(401, "Authentication required"));
    return;
  }

  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user) {
    next(new AppError(401, "Authentication required"));
    return;
  }

  request.auth = { userId: user.id, role: user.role };
  next();
});

export const requireAdmin: RequestHandler = (request, _response, next) => {
  if (request.auth?.role !== "ADMIN") {
    next(new AppError(403, "Administrator access required"));
    return;
  }
  next();
};
