import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";

import { config } from "./config/index.js";
import healthRoutes from "./routes/health.routes.js";

import usersRoutes from "./routes/users.routes.js";
import shipmentsRoutes from "./routes/shipments.routes.js";
import uploadsRoutes from "./routes/uploads.routes.js";

import sessionsRoutes from "./routes/sessions.routes.js";
import passport from "./config/passport.js";

import notFoundMiddleware from "./middlewares/not-found.middleware.js";
import errorMiddleware from "./middlewares/error.middleware.js";

import loggerMiddleware from "./middlewares/logger.middleware.js";

import mocksRoutes from "./routes/mocks.routes.js";

import swaggerUi from "swagger-ui-express";
import swaggerSpec from "./docs/swagger.js";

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
app.use(passport.initialize());
app.use(loggerMiddleware);

// Documentación Swagger
app.use( "/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Health Check
app.use("/api/health", healthRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/shipments", shipmentsRoutes);
app.use("/api/uploads", uploadsRoutes);
app.use("/api/sessions", sessionsRoutes);
app.use("/api/mocks", mocksRoutes);

// Middleware para rutas inexistentes
app.use(notFoundMiddleware);

// Middleware global de errores (siempre al final)
app.use(errorMiddleware);

export default app;