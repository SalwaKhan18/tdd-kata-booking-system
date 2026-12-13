import express from "express";
import cors from "cors";
import { config } from "./config.js";
import { errorHandler } from "./middleware/error-handler.js";
import { authRoutes } from "./routes/auth-routes.js";
import { eventRoutes } from "./routes/event-routes.js";
import { bookingRoutes } from "./routes/booking-routes.js";

export const app = express();

app.use(cors({ origin: config.frontendOrigin }));
app.use(express.json({ limit: "100kb" }));
app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/bookings", bookingRoutes);
app.use((_request, response) => {
  response.status(404).json({ error: "Route not found" });
});
app.use(errorHandler);
