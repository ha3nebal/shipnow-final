import { Router } from "express";
import usersController from "../controllers/users.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";

const router = Router();

// Todas las rutas de usuarios requieren autenticación JWT.
router.use(authenticate("jwt"));

router.get("/", usersController.getUsers);
router.get("/:id", usersController.getUserById);
router.patch("/:id", usersController.updateUser);
router.patch("/:id/deactivate", usersController.deactivateUser);

export default router;