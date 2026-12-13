import { Router } from "express";
import {
  addSeats,
  create,
  list,
  remove,
  search,
  update,
} from "../controllers/event-controller.js";
import { book } from "../controllers/booking-controller.js";
import { asyncHandler } from "../middleware/async-handler.js";
import { authenticate, requireAdmin } from "../middleware/authenticate.js";

export const eventRoutes = Router();

eventRoutes.use(authenticate);
eventRoutes.get("/search", asyncHandler(search));
eventRoutes.get("/", asyncHandler(list));
eventRoutes.post("/", requireAdmin, asyncHandler(create));
eventRoutes.post("/:id/book", asyncHandler(book));
eventRoutes.put("/:id", requireAdmin, asyncHandler(update));
eventRoutes.delete("/:id", requireAdmin, asyncHandler(remove));
eventRoutes.post("/:id/add-seats", requireAdmin, asyncHandler(addSeats));
