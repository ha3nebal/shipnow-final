
import { Router } from "express";

import shipmentsController from "../controllers/shipments.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";

const router = Router();

// Seguimiento público mediante número de seguimiento
router.get("/tracking/:trackingNumber", shipmentsController.getTracking);

// Todas las rutas siguientes requieren autenticación JWT
router.use(authenticate("jwt"));

// Gestión de envíos protegida
router.post("/", shipmentsController.createShipment);
router.get("/", shipmentsController.getShipments);
router.get("/:id", shipmentsController.getShipmentById);
router.patch("/:id", shipmentsController.updateShipment);
router.patch("/:id/status", shipmentsController.updateShipmentStatus);
router.delete("/:id", shipmentsController.deleteShipment);

export default router;
