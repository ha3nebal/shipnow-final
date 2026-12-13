
import mocksService from "../services/mocks.service.js";

class MocksController {
  async generateUsers(req, res, next) {
    try {
      const result = await mocksService.generateUsers(
        req.body.count ?? 5
      );

      return res.status(201).json({
        status: "success",
        message: "Usuarios mock generados correctamente",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async generateShipments(req, res, next) {
    try {
      const result = await mocksService.generateShipments(
        req.body.count ?? 5
      );

      return res.status(201).json({
        status: "success",
        message: "Envíos mock generados correctamente",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new MocksController();
