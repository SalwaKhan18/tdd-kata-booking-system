import type { Request, Response } from "express";
import { authenticateUser, registerUser } from "../services/auth-service.js";

export const register = async (request: Request, response: Response): Promise<void> => {
  const result = await registerUser(request.body);
  response.status(201).json(result);
};

export const login = async (request: Request, response: Response): Promise<void> => {
  const { email, password } = request.body as { email: string; password: string };
  const result = await authenticateUser(email, password);
  response.status(200).json(result);
};
