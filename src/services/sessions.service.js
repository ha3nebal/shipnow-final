
import jwt from "jsonwebtoken";
import { config } from "../config/index.js";
import { UnauthorizedError } from "../utils/errors.js";

class SessionsService {
  createSession(user) {
    if (!user?._id) {
      throw new UnauthorizedError("Usuario no válido");
    }

    const token = jwt.sign(
      {
        role: user.role
      },
      config.jwtSecret,
      {
        subject: String(user._id),
        expiresIn: "1d"
      }
    );

    const safeUser = {
      _id: user._id,
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      role: user.role
    };

    return {
      token,
      user: safeUser
    };
  }

  getCurrentUser(user) {
    if (!user) {
      throw new UnauthorizedError("Sesión no válida");
    }

    const { password, ...safeUser } = user;

    return safeUser;
  }
}

export default new SessionsService();
