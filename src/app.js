import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";

import { config } from "./config/index.js";
import healthRoutes from "./routes/health.routes.js";

const app = express();

app.disable("x-powered-by");

// Seguridad HTTP
app.use(helmet());

// Control de orígenes permitidos
app.use(
  cors({
    origin: config.corsOrigins,
    credentials: true
  })
);

// Límite de solicitudes HTTP
app.use(
  rateLimit({
    windowMs: config.rateLimitWindowMs,
    limit: config.rateLimitMax,
    standardHeaders: true,
    legacyHeaders: false
  })
);

// Procesamiento de solicitudes
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));
app.use(cookieParser());

// Health Check
app.use("/api/health", healthRoutes);

export default app;