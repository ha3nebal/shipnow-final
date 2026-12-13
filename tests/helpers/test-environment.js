import { MongoMemoryServer } from "mongodb-memory-server";
import { rm } from "node:fs/promises";
import path from "node:path";

export const startTestEnvironment = async () => {
  const mongoServer = await MongoMemoryServer.create();

  // Variables exclusivas para las pruebas
  process.env.NODE_ENV = "test";
  process.env.MONGODB_URI = mongoServer.getUri("shipnow_test");
  process.env.JWT_SECRET = "shipnow_test_secret_key_2026_minimum_32_chars";
  process.env.LOG_LEVEL = "error";
  process.env.UPLOAD_DIR = "uploads-test";
  process.env.MAX_FILE_SIZE_MB = "5";
  process.env.INTERNAL_ENDPOINTS_ENABLED = "true";
  process.env.RATE_LIMIT_MAX = "1000";

  const uploadDirectory = path.resolve(process.env.UPLOAD_DIR);

  try {
    // Importar después de configurar las variables
    const { default: app } = await import("../../src/app.js");

    const { connectDatabase, disconnectDatabase } =
      await import("../../src/config/database.js");

    await connectDatabase();

    const close = async () => {
      try {
        await disconnectDatabase();
      } finally {
        try {
          await mongoServer.stop();
        } finally {
          await rm(uploadDirectory, {
            recursive: true,
            force: true
          });
        }
      }
    };

    return { app, close };
  } catch (error) {
    await mongoServer.stop();
    await rm(uploadDirectory, {
      recursive: true,
      force: true
    });
    throw error;
  }
};