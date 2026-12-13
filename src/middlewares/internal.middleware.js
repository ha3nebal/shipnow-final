
import { config } from "../config/index.js";
import { ForbiddenError } from "../utils/errors.js";

const internalMiddleware = (req, res, next) => {
  if (
    !config.internalEndpointsEnabled ||
    config.nodeEnv === "production"
  ) {
    return next(
      new ForbiddenError(
        "Los endpoints internos están deshabilitados"
      )
    );
  }

  next();
};

export default internalMiddleware;
