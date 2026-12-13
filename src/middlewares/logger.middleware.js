
import logger from "../config/logger.js";

const loggerMiddleware = (req, res, next) => {
  const start = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - start;

    const logData = {
      method: req.method,
      url: req.originalUrl,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip
    };

    if (res.statusCode >= 500) {
      logger.error("Solicitud HTTP con error", logData);
    } else if (res.statusCode >= 400) {
      logger.warn("Solicitud HTTP rechazada", logData);
    } else {
      logger.info("Solicitud HTTP completada", logData);
    }
  });

  next();
};

export default loggerMiddleware;
