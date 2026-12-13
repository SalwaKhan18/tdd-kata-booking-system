import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import type { User } from "@prisma/client";
import { config } from "../config.js";
import { AppError } from "../errors/app-error.js";
import { createUser, findUserByEmail } from "../repositories/user-repository.js";
import type { z } from "zod";
import type { registerSchema } from "../validation/auth.js";

type Registration = z.infer<typeof registerSchema>;
type SafeUser = Pick<User, "id" | "name" | "email" | "role" | "createdAt">;

const toSafeUser = ({ id, name, email, role, createdAt }: User): SafeUser => ({
  id,
  name,
  email,
  role,
  createdAt,
});

const issueToken = (user: User): string =>
  jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtTtlSeconds,
  });

export const registerUser = async (input: Registration) => {
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await createUser({
    name: input.name,
    email: input.email,
    passwordHash,
  });

  return { token: issueToken(user), user: toSafeUser(user) };
};

export const authenticateUser = async (email: string, password: string) => {
  const user = await findUserByEmail(email);

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError(401, "Invalid email or password");
  }

  return { token: issueToken(user), user: toSafeUser(user) };
};
