
import sessionsService from "../services/sessions.service.js";

class SessionsController {
  async login(req, res, next) {
    try {
      const session = sessionsService.createSession(req.user);

      res.cookie("token", session.token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 24 * 60 * 60 * 1000,
        path: "/"
      });

      return res.status(200).json({
        status: "success",
        message: "Inicio de sesión correcto",
        data: {
          user: session.user
        }
      });
    } catch (error) {
      next(error);
    }
  }

  async current(req, res, next) {
    try {
      const user = sessionsService.getCurrentUser(req.user);

      return res.status(200).json({
        status: "success",
        data: user
      });
    } catch (error) {
      next(error);
    }
  }

  async logout(req, res, next) {
    try {
      res.clearCookie("token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/"
      });

      return res.status(200).json({
        status: "success",
        message: "Sesión cerrada correctamente"
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new SessionsController();
