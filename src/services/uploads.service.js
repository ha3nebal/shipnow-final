
import {
  unlink,
  readFile,
  realpath,
  lstat
} from "node:fs/promises";
import path from "node:path";

import uploadsRepository from "../repositories/uploads.repository.js";
import usersRepository from "../repositories/users.repository.js";
import shipmentsRepository from "../repositories/shipments.repository.js";

import {
  USER_ROLES,
  UPLOAD_TYPES,
  ALLOWED_FILE_TYPES
} from "../constants/index.js";

import { config } from "../config/index.js";
import logger from "../config/logger.js";

import {
  FileRequiredError,
  InvalidFileTypeError,
  ValidationError,
  ForbiddenError,
  NotFoundError
} from "../utils/errors.js";

// =====================================================
// FUNCIONES AUXILIARES
// =====================================================

const getActorId = (actor) => actor?.id ?? actor?._id;

const isAdmin = (actor) => actor?.role === USER_ROLES.ADMIN;

const isPathInsideDirectory = (directory, filePath) => {
  const relativePath = path.relative(directory, filePath);

  return (
    relativePath !== "" &&
    relativePath !== ".." &&
    !relativePath.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relativePath)
  );
};

// =====================================================
// DETECCIÓN DEL TIPO REAL DE ARCHIVO
// =====================================================

const detectMimeType = (buffer) => {
  // PDF
  if (buffer.subarray(0, 5).toString() === "%PDF-") {
    return "application/pdf";
  }

  // JPEG
  if (
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "image/jpeg";
  }

  // PNG
  if (
    buffer.subarray(0, 8).equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    )
  ) {
    return "image/png";
  }

  // WEBP
  if (
    buffer.subarray(0, 4).toString() === "RIFF" &&
    buffer.subarray(8, 12).toString() === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
};

// =====================================================
// SANITIZACIÓN DE DATOS
// =====================================================

// Nunca enviar la ruta física del servidor al cliente.
const sanitizeUpload = (upload) => {
  const data =
    typeof upload.toObject === "function"
      ? upload.toObject()
      : { ...upload };

  delete data.storage_path;

  return data;
};

// =====================================================
// GESTIÓN DE ARCHIVOS FÍSICOS
// =====================================================

// Elimina un archivo físico y registra errores con Winston.
const removePhysicalFile = async (filePath) => {
  if (!filePath) return;

  try {
    await unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      logger.error("No se pudo eliminar el archivo físico", {
        error: error.message,
        filePath,
        operation: "removePhysicalFile"
      });
    }
  }
};

// Comprueba que el archivo exista, sea regular y esté
// dentro del directorio de almacenamiento autorizado.
const getSafeUploadPath = async (storagePath) => {
  if (!storagePath) {
    throw new ValidationError(
      "El archivo no tiene una ruta física registrada"
    );
  }

  let uploadDirectory;

  try {
    uploadDirectory = await realpath(
      path.resolve(config.uploadDir)
    );
  } catch (error) {
    if (error.code === "ENOENT") {
      throw new NotFoundError(
        "El directorio de almacenamiento no existe"
      );
    }

    throw error;
  }

  const filePath = path.resolve(storagePath);

  if (!isPathInsideDirectory(uploadDirectory, filePath)) {
    throw new ValidationError(
      "La ruta del archivo está fuera del directorio de almacenamiento"
    );
  }

  let fileStats;

  try {
    fileStats = await lstat(filePath);
  } catch (error) {
    if (error.code === "ENOENT") {
      throw new NotFoundError(
        "El archivo físico no existe"
      );
    }

    throw error;
  }

  if (fileStats.isSymbolicLink() || !fileStats.isFile()) {
    throw new ValidationError(
      "La ruta no corresponde a un archivo regular permitido"
    );
  }

  let realFilePath;

  try {
    realFilePath = await realpath(filePath);
  } catch (error) {
    if (error.code === "ENOENT") {
      throw new NotFoundError(
        "El archivo físico no existe"
      );
    }

    throw error;
  }

  if (!isPathInsideDirectory(uploadDirectory, realFilePath)) {
    throw new ValidationError(
      "La ruta física del archivo está fuera del directorio permitido"
    );
  }

  return realFilePath;
};

// =====================================================
// SERVICIO DE UPLOADS
// =====================================================

class UploadsService {
  // =====================================================
  // CREAR ARCHIVO
  // =====================================================

  async createUpload(file, uploadData, actor) {
    if (!file) {
      throw new FileRequiredError();
    }

    try {
      if (!getActorId(actor)) {
        throw new ForbiddenError("Usuario no autenticado");
      }

      if (!ALLOWED_FILE_TYPES.includes(file.mimetype)) {
        throw new InvalidFileTypeError();
      }

      if (file.size > config.maxFileSizeBytes) {
        throw new ValidationError(
          "El archivo supera el tamaño máximo permitido"
        );
      }

      // Comprobar el contenido real del archivo.
      const fileBuffer = await readFile(file.path);
      const detectedMimeType = detectMimeType(fileBuffer);

      if (!detectedMimeType || detectedMimeType !== file.mimetype) {
        throw new InvalidFileTypeError(
          "El contenido del archivo no coincide con su tipo declarado"
        );
      }

      const {
        related_model,
        related_id,
        upload_type
      } = uploadData;

      if (!related_model || !related_id || !upload_type) {
        throw new ValidationError(
          "Debes indicar related_model, related_id y upload_type"
        );
      }

      // Buscar el recurso relacionado.
      let resource;

      if (
        related_model === "User" &&
        upload_type === UPLOAD_TYPES.USER_DOCUMENT
      ) {
        resource = await usersRepository.findById(related_id);
      } else if (
        related_model === "Shipment" &&
        upload_type === UPLOAD_TYPES.SHIPMENT_RECEIPT
      ) {
        resource = await shipmentsRepository.findById(related_id);
      } else {
        throw new ValidationError(
          "La combinación de recurso y tipo de archivo no es válida"
        );
      }

      if (!resource) {
        throw new NotFoundError(
          "Recurso relacionado no encontrado"
        );
      }

      // Obtener propietario del recurso.
      const ownerId =
        related_model === "User"
          ? resource._id
          : resource.user?._id ?? resource.user;

      // Validar permisos.
      if (
        !isAdmin(actor) &&
        String(ownerId) !== String(getActorId(actor))
      ) {
        throw new ForbiddenError(
          "No tienes permiso para cargar archivos en este recurso"
        );
      }

      // Registrar metadatos en MongoDB.
      const upload = await uploadsRepository.create({
        original_name: file.originalname,
        stored_name: file.filename,
        storage_path: file.path,
        mime_type: detectedMimeType,
        size: file.size,
        upload_type,
        uploaded_by: getActorId(actor),
        related_model,
        related_id
      });

      return sanitizeUpload(upload);
    } catch (error) {
      // Si falla la validación o el registro, limpiar el archivo.
      await removePhysicalFile(file.path);
      throw error;
    }
  }

  // =====================================================
  // CONSULTAR ARCHIVOS
  // =====================================================

  async getUploads(relatedModel, relatedId, actor) {
    if (!getActorId(actor)) {
      throw new ForbiddenError("Usuario no autenticado");
    }

    let resource;

    if (relatedModel === "User") {
      resource = await usersRepository.findById(relatedId);
    } else if (relatedModel === "Shipment") {
      resource = await shipmentsRepository.findById(relatedId);
    } else {
      throw new ValidationError(
        "El tipo de recurso solicitado no es válido"
      );
    }

    if (!resource) {
      throw new NotFoundError(
        "Recurso relacionado no encontrado"
      );
    }

    const ownerId =
      relatedModel === "User"
        ? resource._id
        : resource.user?._id ?? resource.user;

    if (
      !isAdmin(actor) &&
      String(ownerId) !== String(getActorId(actor))
    ) {
      throw new ForbiddenError(
        "No tienes permiso para consultar estos archivos"
      );
    }

    const uploads = await uploadsRepository.findByRelatedResource(
      relatedModel,
      relatedId
    );

    return uploads.map(sanitizeUpload);
  }

  // =====================================================
  // ELIMINAR ARCHIVO
  // =====================================================

  async deleteUpload(id, actor) {
    if (!getActorId(actor)) {
      throw new ForbiddenError("Usuario no autenticado");
    }

    // Buscar el registro en MongoDB.
    const upload = await uploadsRepository.findById(id);

    if (!upload) {
      throw new NotFoundError("Archivo no encontrado");
    }

    // Buscar el recurso relacionado.
    let resource;

    if (upload.related_model === "User") {
      resource = await usersRepository.findById(
        upload.related_id
      );
    } else if (upload.related_model === "Shipment") {
      resource = await shipmentsRepository.findById(
        upload.related_id
      );
    } else {
      throw new ValidationError(
        "El tipo de recurso asociado al archivo no es válido"
      );
    }

    if (!resource) {
      throw new NotFoundError(
        "El recurso asociado al archivo no existe"
      );
    }

    // Obtener propietario del recurso.
    const ownerId =
      upload.related_model === "User"
        ? resource._id
        : resource.user?._id ?? resource.user;

    // Validar permisos.
    if (
      !isAdmin(actor) &&
      String(ownerId) !== String(getActorId(actor))
    ) {
      throw new ForbiddenError(
        "No tienes permiso para eliminar este archivo"
      );
    }

    // Validar ruta física y seguridad del archivo.
    const filePath = await getSafeUploadPath(
      upload.storage_path
    );

    // Eliminar archivo físico.
    try {
      await unlink(filePath);
    } catch (error) {
      if (error.code !== "ENOENT") {
        throw error;
      }
    }

    // Eliminar registro de MongoDB.
    const deletedUpload = await uploadsRepository.deleteById(id);

    if (!deletedUpload) {
      throw new NotFoundError(
        "No se pudo eliminar el registro del archivo"
      );
    }

    return sanitizeUpload(deletedUpload);
  }
}

export default new UploadsService();
