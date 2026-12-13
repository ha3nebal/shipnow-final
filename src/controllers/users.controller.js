
import usersService from "../services/users.service.js";

class UsersController {
  async register(req, res, next) {
    try {
      const user = await usersService.register(req.body);

      return res.status(201).json({
        status: "success",
        message: "Usuario registrado correctamente",
        data: user
      });
    } catch (error) {
      next(error);
    }
  }

  async getUsers(req, res, next) {
    try {
      const result = await usersService.getUsers(req.query, req.user);

      return res.status(200).json({
        status: "success",
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async getUserById(req, res, next) {
    try {
      const user = await usersService.getUserById(
        req.params.id,
        req.user
      );

      return res.status(200).json({
        status: "success",
        data: user
      });
    } catch (error) {
      next(error);
    }
  }

  async updateUser(req, res, next) {
    try {
      const user = await usersService.updateUser(
        req.params.id,
        req.body,
        req.user
      );

      return res.status(200).json({
        status: "success",
        message: "Usuario actualizado correctamente",
        data: user
      });
    } catch (error) {
      next(error);
    }
  }

  async deactivateUser(req, res, next) {
    try {
      const user = await usersService.deactivateUser(
        req.params.id,
        req.user
      );

      return res.status(200).json({
        status: "success",
        message: "Usuario desactivado correctamente",
        data: user
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new UsersController();
