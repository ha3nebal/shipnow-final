
import winston from "winston";
import path from "node:path";

import { config } from "./index.js";

const logDirectory = path.resolve("logs");

const logger = winston.createLogger({
  level: config.logLevel,

  format: winston.format.combine(
    winston.format.timestamp({
      format: "YYYY-MM-DD HH:mm:ss"
    }),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),

  transports: [
    // Registro general
    new winston.transports.File({
      filename: path.join(logDirectory, "combined.log"),
      level: "info"
    }),

    // Registro exclusivo de errores
    new winston.transports.File({
      filename: path.join(logDirectory, "error.log"),
      level: "error"
    })
  ]
});

// Consola únicamente en desarrollo
if (config.nodeEnv === "development") {
  logger.add(
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.timestamp({
          format: "HH:mm:ss"
        }),
        winston.format.printf(({ timestamp, level, message, stack }) => {
          return `${timestamp} [${level}]: ${stack || message}`;
        })
      )
    })
  );
}

export default logger;
