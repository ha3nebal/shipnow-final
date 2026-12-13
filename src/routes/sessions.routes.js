
import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware.js";

import usersController from "../controllers/users.controller.js";
import sessionsController from "../controllers/sessions.controller.js";

const router = Router();

// Registro público
router.post("/register", usersController.register);

// Inicio de sesión con Passport Local
router.post(
  "/login",
  authenticate("local"),
  sessionsController.login
);

// Consultar sesión actual
router.get(
  "/current",
  authenticate("jwt"),
  sessionsController.current
);

// Cerrar sesión
router.post("/logout", sessionsController.logout);

export default router;
