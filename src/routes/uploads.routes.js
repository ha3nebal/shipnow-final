
import { Router } from "express";

import uploadsController from "../controllers/uploads.controller.js";
import upload from "../middlewares/upload.middleware.js";
import { authenticate } from "../middlewares/auth.middleware.js";

const router = Router();

// Todas las operaciones requieren autenticación JWT
router.use(authenticate("jwt"));

// Cargar un archivo
router.post(
  "/",
  upload.single("file"),
  uploadsController.uploadFile
);

// Eliminar un archivo
router.delete("/:id", uploadsController.deleteUpload);

// Consultar archivos asociados a un usuario o envío
router.get(
  "/:relatedModel/:relatedId",
  uploadsController.getUploads
);

export default router;
