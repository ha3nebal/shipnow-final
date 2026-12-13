
import multer from "multer";
import { AppError } from "../utils/errors.js";
import logger from "../config/logger.js";

const errorMiddleware = (err, req, res, next) => {
  let statusCode = 500;
  let code = "INTERNAL_SERVER_ERROR";
  let message = "Error interno del servidor";
  let details;

  // Errores personalizados de la aplicación
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
  }

  // Errores de validación de Mongoose
  else if (err.name === "ValidationError") {
    statusCode = 400;
    code = "DATABASE_VALIDATION_ERROR";
    message = "Los datos proporcionados no son válidos";

    details = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message
    }));
  }

  // ID de MongoDB con formato incorrecto
  else if (err.name === "CastError") {
    statusCode = 400;
    code = "INVALID_ID";
    message = "El identificador proporcionado no es válido";
  }

  // Índice único duplicado de MongoDB
  else if (err.code === 11000) {
    statusCode = 409;
    code = "DUPLICATE_RESOURCE";
    message = "Ya existe un registro con esos datos";
    details = {
      fields: Object.keys(err.keyValue || {})
    };
  }

  // Errores de JWT
  else if (
    err.name === "JsonWebTokenError" ||
    err.name === "TokenExpiredError"
  ) {
    statusCode = 401;
    code = "INVALID_TOKEN";
    message = "El token no es válido o ha expirado";
  }

  // Errores de Multer
  else if (err instanceof multer.MulterError) {
    statusCode = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    code = err.code;
    message =
      err.code === "LIMIT_FILE_SIZE"
        ? "El archivo supera el tamaño máximo permitido"
        : "Error al procesar el archivo";
  }

  // Errores de sintaxis en JSON
  else if (err.type === "entity.parse.failed") {
    statusCode = 400;
    code = "INVALID_JSON";
    message = "El cuerpo de la solicitud contiene JSON inválido";
  }

  // Errores de validación de Zod
  else if (err.name === "ZodError") {
    statusCode = 400;
    code = "SCHEMA_VALIDATION_ERROR";
    message = "Los datos proporcionados no cumplen el esquema";
    details = err.issues;
  }

  // Registrar errores en el servidor
  if (statusCode >= 500) {
  logger.error("Error interno de la aplicación", {
    error: err.message,
    stack: err.stack,
    code,
    method: req.method,
    url: req.originalUrl
  });
} else {
  logger.warn("Error controlado de la aplicación", {
    code,
    message,
    statusCode,
    method: req.method,
    url: req.originalUrl
  });
}

  const response = {
    status: "error",
    error: {
      code,
      message
    }
  };

  if (details) {
    response.error.details = details;
  }

  // No exponer detalles internos en producción
  if (statusCode >= 500 && process.env.NODE_ENV === "production") {
    delete response.error.details;
  }

  return res.status(statusCode).json(response);
};

export default errorMiddleware;
