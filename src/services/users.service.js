
import usersRepository from "../repositories/users.repository.js";
import { hashPassword } from "../utils/hash.js";
import { USER_ROLES } from "../constants/index.js";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
  ForbiddenError
} from "../utils/errors.js";

const sanitizeUser = (user) => {
  if (!user) return null;

  const data = typeof user.toObject === "function"
    ? user.toObject()
    : { ...user };

  delete data.password;

  return data;
};

class UsersService {
  async register(userData) {
    const { first_name, last_name, email, password, phone } = userData;

    if (!first_name || !last_name || !email || !password) {
      throw new ValidationError(
        "Nombre, apellido, correo y contraseña son obligatorios"
      );
    }

    if (password.length < 8) {
      throw new ValidationError(
        "La contraseña debe tener al menos 8 caracteres"
      );
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await usersRepository.findByEmail(
      normalizedEmail
    );

    if (existingUser) {
      throw new ConflictError("El correo electrónico ya está registrado");
    }

    const hashedPassword = await hashPassword(password);

    try {
      const newUser = await usersRepository.create({
        first_name,
        last_name,
        email: normalizedEmail,
        password: hashedPassword,
        phone,
        role: USER_ROLES.USER
      });

      return sanitizeUser(newUser);
    } catch (error) {
      if (error.code === 11000) {
        throw new ConflictError("El correo electrónico ya está registrado");
      }

      throw error;
    }
  }

  async getUserById(id, actor) {
    const user = await usersRepository.findById(id);

    if (!user) {
      throw new NotFoundError("Usuario no encontrado");
    }

    const isAdmin = actor?.role === USER_ROLES.ADMIN;
    const isOwner = String(actor?.id ?? actor?._id) === String(user._id);

    if (!isAdmin && !isOwner) {
      throw new ForbiddenError();
    }

    return sanitizeUser(user);
  }

  async getUsers(filters = {}, actor) {
    if (actor?.role !== USER_ROLES.ADMIN) {
      throw new ForbiddenError("Solo los administradores pueden listar usuarios");
    }

    const page = Number(filters.page ?? 1);
    const limit = Number(filters.limit ?? 10);

    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 100
    ) {
      throw new ValidationError("Parámetros de paginación inválidos");
    }

    return usersRepository.findAll({
      page,
      limit,
      role: filters.role,
      active: filters.active
    });
  }

  async updateUser(id, updateData, actor) {
    const user = await usersRepository.findById(id);

    if (!user) {
      throw new NotFoundError("Usuario no encontrado");
    }

    const isAdmin = actor?.role === USER_ROLES.ADMIN;
    const isOwner = String(actor?.id ?? actor?._id) === String(user._id);

    if (!isAdmin && !isOwner) {
      throw new ForbiddenError();
    }

    const allowedFields = [
      "first_name",
      "last_name",
      "email",
      "phone"
    ];

    const dataToUpdate = {};

    for (const field of allowedFields) {
      if (updateData[field] !== undefined) {
        dataToUpdate[field] = updateData[field];
      }
    }

    if (dataToUpdate.email) {
      dataToUpdate.email = dataToUpdate.email.toLowerCase().trim();

      const existingUser = await usersRepository.findByEmail(
        dataToUpdate.email
      );

      if (existingUser && String(existingUser._id) !== String(id)) {
        throw new ConflictError("El correo electrónico ya está registrado");
      }
    }

    if (Object.keys(dataToUpdate).length === 0) {
      throw new ValidationError("No hay campos válidos para actualizar");
    }

    const updatedUser = await usersRepository.updateById(
      id,
      dataToUpdate
    );

    if (!updatedUser) {
      throw new NotFoundError("Usuario no encontrado");
    }

    return sanitizeUser(updatedUser);
  }

  async deactivateUser(id, actor) {
    if (actor?.role !== USER_ROLES.ADMIN) {
      throw new ForbiddenError(
        "Solo los administradores pueden desactivar usuarios"
      );
    }

    const user = await usersRepository.deactivateById(id);

    if (!user) {
      throw new NotFoundError("Usuario no encontrado");
    }

    return sanitizeUser(user);
  }
}

export default new UsersService();
