import type { User } from "@prisma/client";
import { prisma } from "../db.js";

export type NewUser = Pick<User, "name" | "email" | "passwordHash">;

export const createUser = (data: NewUser): Promise<User> =>
  prisma.user.create({ data: { ...data, role: "USER" } });

export const findUserByEmail = (email: string): Promise<User | null> =>
  prisma.user.findUnique({ where: { email } });
