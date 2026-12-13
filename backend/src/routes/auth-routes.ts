import { Router } from "express";
import { login, register } from "../controllers/auth-controller.js";
import { asyncHandler } from "../middleware/async-handler.js";
import { validateBody } from "../middleware/validate-body.js";
import { loginSchema, registerSchema } from "../validation/auth.js";

export const authRoutes = Router();

authRoutes.post("/register", validateBody(registerSchema), asyncHandler(register));
authRoutes.post("/login", validateBody(loginSchema), asyncHandler(login));
