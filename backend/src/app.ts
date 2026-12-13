import express from "express";
import cors from "cors";
import { config } from "./config.js";
import { errorHandler } from "./middleware/error-handler.js";
import { authRoutes } from "./routes/auth-routes.js";

export const app = express();

app.use(cors({ origin: config.frontendOrigin }));
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use(errorHandler);
