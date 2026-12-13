
import { Router } from "express";

import mocksController from "../controllers/mocks.controller.js";
import internalMiddleware from "../middlewares/internal.middleware.js";

const router = Router();

router.use(internalMiddleware);

router.post("/users", mocksController.generateUsers);
router.post("/shipments", mocksController.generateShipments);

export default router;
