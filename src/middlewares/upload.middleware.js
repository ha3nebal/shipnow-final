
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { randomUUID } from "node:crypto";

import { config } from "../config/index.js";
import { ALLOWED_FILE_TYPES } from "../constants/index.js";
import { InvalidFileTypeError } from "../utils/errors.js";

// Directorio absoluto de almacenamiento.
const uploadDirectory = path.resolve(config.uploadDir);

// Crear el directorio si todavía no existe.
fs.mkdirSync(uploadDirectory, { recursive: true });

// Extensiones determinadas por el MIME permitido.
const MIME_EXTENSIONS = Object.freeze({
  "application/pdf": ".pdf",
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp"
});

// Configuración del almacenamiento.
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory);
  },

  filename: (req, file, cb) => {
    const extension = MIME_EXTENSIONS[file.mimetype];

    if (!extension) {
      return cb(new InvalidFileTypeError());
    }

    const filename = `${randomUUID()}${extension}`;

    cb(null, filename);
  }
});

// Validación del tipo de archivo declarado.
const fileFilter = (req, file, cb) => {
  if (!ALLOWED_FILE_TYPES.includes(file.mimetype)) {
    return cb(
      new InvalidFileTypeError(
        "Solo se permiten archivos PDF, JPG, PNG y WEBP"
      )
    );
  }

  cb(null, true);
};

// Configuración de Multer.
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: config.maxFileSizeBytes,
    files: 1
  }
});

export default upload;
