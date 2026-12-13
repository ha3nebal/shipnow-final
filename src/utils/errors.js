
export class AppError extends Error {
  constructor(message, statusCode = 500, code = "INTERNAL_ERROR") {
    super(message);

    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;

    Error.captureStackTrace?.(this, this.constructor);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Recurso no encontrado") {
    super(message, 404, "RESOURCE_NOT_FOUND");
  }
}

export class ValidationError extends AppError {
  constructor(message = "Datos inválidos") {
    super(message, 400, "VALIDATION_ERROR");
  }
}

export class InvalidStateError extends AppError {
  constructor(message = "Estado inválido") {
    super(message, 409, "INVALID_STATE");
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "No autorizado") {
    super(message, 401, "UNAUTHORIZED");
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "No tienes permisos para realizar esta operación") {
    super(message, 403, "FORBIDDEN");
  }
}

export class ConflictError extends AppError {
  constructor(message = "El recurso ya existe") {
    super(message, 409, "RESOURCE_CONFLICT");
  }
}

export class FileRequiredError extends AppError {
  constructor(message = "Se requiere un archivo") {
    super(message, 400, "FILE_REQUIRED");
  }
}

export class InvalidFileTypeError extends AppError {
  constructor(message = "Tipo de archivo no permitido") {
    super(message, 400, "INVALID_FILE_TYPE");
  }
}

export class InvalidMockCountError extends AppError {
  constructor(message = "Cantidad de mocks inválida") {
    super(message, 400, "INVALID_MOCK_COUNT");
  }
}
