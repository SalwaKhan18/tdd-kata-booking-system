import type { Request, Response } from "express";
import { registerUser } from "../services/auth-service.js";

export const register = async (request: Request, response: Response): Promise<void> => {
  const result = await registerUser(request.body);
  response.status(201).json(result);
};
