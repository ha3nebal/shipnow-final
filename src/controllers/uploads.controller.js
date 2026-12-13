
import uploadsService from "../services/uploads.service.js";

class UploadsController {
  async uploadFile(req, res, next) {
    try {
      const upload = await uploadsService.createUpload(
        req.file,
        req.body,
        req.user
      );

      return res.status(201).json({
        status: "success",
        message: "Archivo cargado correctamente",
        data: upload
      });
    } catch (error) {
      next(error);
    }
  }

  async getUploads(req, res, next) {
    try {
      const uploads = await uploadsService.getUploads(
        req.params.relatedModel,
        req.params.relatedId,
        req.user
      );

      return res.status(200).json({
        status: "success",
        data: uploads
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteUpload(req, res, next) {
    try {
      const upload = await uploadsService.deleteUpload(
        req.params.id,
        req.user
      );

      return res.status(200).json({
        status: "success",
        message: "Archivo eliminado correctamente",
        data: upload
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new UploadsController();
