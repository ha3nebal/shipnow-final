import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(8080),

  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  MONGODB_URI: z.string().min(1, "MONGODB_URI es obligatoria"),

  JWT_SECRET: z
    .string()
    .min(32, "JWT_SECRET debe tener al menos 32 caracteres"),

  LOG_LEVEL: z
    .enum(["error", "warn", "info", "http", "verbose", "debug", "silly"])
    .default("info"),

  UPLOAD_DIR: z.string().default("uploads"),

  MAX_FILE_SIZE_MB: z.coerce.number().int().min(1).max(20).default(5),

  CORS_ORIGIN: z.string().default("http://localhost:3000"),

  RATE_LIMIT_WINDOW_MS: z.coerce.number().positive().default(900000),

  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),

  INTERNAL_ENDPOINTS_ENABLED: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true")
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("Error en la configuración de variables de entorno:");

  result.error.issues.forEach((issue) => {
    console.error(`- ${issue.path.join(".")}: ${issue.message}`);
  });

  throw new Error("Configuración de entorno inválida");
}

const env = result.data;

export const config = Object.freeze({
  port: env.PORT,
  nodeEnv: env.NODE_ENV,
  mongodbUri: env.MONGODB_URI,
  jwtSecret: env.JWT_SECRET,
  logLevel: env.LOG_LEVEL,
  uploadDir: env.UPLOAD_DIR,
  maxFileSizeBytes: env.MAX_FILE_SIZE_MB * 1024 * 1024,
  corsOrigins: env.CORS_ORIGIN.split(",").map((origin) => origin.trim()),
  rateLimitWindowMs: env.RATE_LIMIT_WINDOW_MS,
  rateLimitMax: env.RATE_LIMIT_MAX,
  internalEndpointsEnabled: env.INTERNAL_ENDPOINTS_ENABLED
});