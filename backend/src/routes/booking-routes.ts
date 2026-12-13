import { Router } from "express";
import { cancel, listMine } from "../controllers/booking-controller.js";
import { asyncHandler } from "../middleware/async-handler.js";
import { authenticate } from "../middleware/authenticate.js";

export const bookingRoutes = Router();

bookingRoutes.use(authenticate);
bookingRoutes.get("/me", asyncHandler(listMine));
bookingRoutes.post("/:id/cancel", asyncHandler(cancel));
