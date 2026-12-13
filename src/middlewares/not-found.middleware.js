
import { NotFoundError } from "../utils/errors.js";

const notFoundMiddleware = (req, res, next) => {
  next(
    new NotFoundError(
      `Ruta no encontrada: ${req.method} ${req.originalUrl}`
    )
  );
};

export default notFoundMiddleware;
