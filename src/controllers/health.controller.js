import mongoose from "mongoose";
import { config } from "../config/index.js";

export const getHealth = (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;

  const response = {
    status: databaseConnected ? "ok" : "degraded",
    environment: config.nodeEnv,
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    database: {
      status: databaseConnected ? "connected" : "disconnected"
    }
  };

  return res.status(databaseConnected ? 200 : 503).json(response);
};