
import passport from "../config/passport.js";
import { UnauthorizedError } from "../utils/errors.js";

export const authenticate = (strategy = "jwt") => {
  return (req, res, next) => {
    passport.authenticate(
      strategy,
      { session: false },
      (error, user, info) => {
        if (error) {
          return next(error);
        }

        if (!user) {
          const message =
            strategy === "local"
              ? "Credenciales incorrectas"
              : "No autorizado";

          return next(new UnauthorizedError(message));
        }

        req.user = user;

        return next();
      }
    )(req, res, next);
  };
};
