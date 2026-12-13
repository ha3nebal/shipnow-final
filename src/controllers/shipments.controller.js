
import shipmentsService from "../services/shipments.service.js";

class ShipmentsController {
  async createShipment(req, res, next) {
    try {
      const shipment = await shipmentsService.createShipment(
        req.body,
        req.user
      );

      return res.status(201).json({
        status: "success",
        message: "Envío creado correctamente",
        data: shipment
      });
    } catch (error) {
      next(error);
    }
  }

  async getShipments(req, res, next) {
    try {
      const result = await shipmentsService.getShipments(
        req.query,
        req.user
      );

      return res.status(200).json({
        status: "success",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async getShipmentById(req, res, next) {
    try {
      const shipment = await shipmentsService.getShipmentById(
        req.params.id,
        req.user
      );

      return res.status(200).json({
        status: "success",
        data: shipment
      });
    } catch (error) {
      next(error);
    }
  }

  async updateShipment(req, res, next) {
    try {
      const shipment = await shipmentsService.updateShipment(
        req.params.id,
        req.body,
        req.user
      );

      return res.status(200).json({
        status: "success",
        message: "Envío actualizado correctamente",
        data: shipment
      });
    } catch (error) {
      next(error);
    }
  }


async updateShipmentStatus(req, res, next) {
  try {
    const { status, ...details } = req.body;

    const shipment = await shipmentsService.updateShipmentStatus(
      req.params.id,
      status,
      details,
      req.user
    );

    return res.status(200).json({
      status: "success",
      message: "Estado del envío actualizado correctamente",
      data: shipment
    });
  } catch (error) {
    next(error);
  }
}

  async getTracking(req, res, next) {
    try {
      const tracking = await shipmentsService.getTracking(
        req.params.trackingNumber
      );

      return res.status(200).json({
        status: "success",
        data: tracking
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteShipment(req, res, next) {
    try {
      await shipmentsService.deleteShipment(
        req.params.id,
        req.user
      );

      return res.status(200).json({
        status: "success",
        message: "Envío eliminado correctamente"
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new ShipmentsController();
