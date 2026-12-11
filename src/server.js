import app from "./app.js";
import { config } from "./config/index.js";
import {
  connectDatabase,
  disconnectDatabase
} from "./config/database.js";

let server;

const startServer = async () => {
  try {
    await connectDatabase();

    server = app.listen(config.port, () => {
      console.info(
        `ShipNow funcionando en puerto ${config.port} (${config.nodeEnv})`
      );
    });
  } catch (error) {
    console.error("No se pudo iniciar ShipNow:", error.message);
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  console.info(`${signal}: cerrando ShipNow...`);

  if (server) {
    server.close(async () => {
      try {
        await disconnectDatabase();
        process.exit(0);
      } catch (error) {
        console.error("Error durante el cierre:", error.message);
        process.exit(1);
      }
    });
  } else {
    process.exit(0);
  }
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

startServer();