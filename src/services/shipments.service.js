
import { randomBytes } from "node:crypto";

import shipmentsRepository from "../repositories/shipments.repository.js";
import usersRepository from "../repositories/users.repository.js";

import {
  SHIPMENT_STATUS,
  USER_ROLES,
  MAX_PAGE_SIZE
} from "../constants/index.js";

import {
  NotFoundError,
  ValidationError,
  ForbiddenError,
  InvalidStateError,
  ConflictError
} from "../utils/errors.js";

const getActorId = (actor) => actor?.id ?? actor?._id;

const getOwnerId = (shipment) => {
  return shipment.user?._id ?? shipment.user;
};

const isOwner = (shipment, actor) => {
  return String(getOwnerId(shipment)) === String(getActorId(actor));
};

const isAdmin = (actor) => actor?.role === USER_ROLES.ADMIN;

const assertShipmentAccess = (shipment, actor) => {
  if (!isAdmin(actor) && !isOwner(shipment, actor)) {
    throw new ForbiddenError(
      "No tienes permiso para acceder a este envío"
    );
  }
};

const generateTrackingNumber = () => {
  const randomCode = randomBytes(4).toString("hex").toUpperCase();

  return `SN-${Date.now()}-${randomCode}`;
};

const allowedTransitions = {
  [SHIPMENT_STATUS.PENDING]: [
    SHIPMENT_STATUS.PROCESSING,
    SHIPMENT_STATUS.CANCELLED
  ],

  [SHIPMENT_STATUS.PROCESSING]: [
    SHIPMENT_STATUS.IN_TRANSIT,
    SHIPMENT_STATUS.CANCELLED
  ],

  [SHIPMENT_STATUS.IN_TRANSIT]: [
    SHIPMENT_STATUS.DELIVERED
  ],

  [SHIPMENT_STATUS.DELIVERED]: [],

  [SHIPMENT_STATUS.CANCELLED]: []
};

class ShipmentsService {
  async createShipment(shipmentData, actor) {
    const userId = getActorId(actor);

    if (!userId) {
      throw new ForbiddenError("Usuario no autenticado");
    }

    const user = await usersRepository.findById(userId);

    if (!user || !user.active) {
      throw new NotFoundError("Usuario no encontrado o inactivo");
    }

    const {
      sender,
      recipient,
      package: packageData,
      notes
    } = shipmentData;

    if (!sender || !recipient || !packageData) {
      throw new ValidationError(
        "Remitente, destinatario y paquete son obligatorios"
      );
    }

    const trackingNumber = generateTrackingNumber();

    try {
      return await shipmentsRepository.create({
        tracking_number: trackingNumber,
        user: userId,
        sender,
        recipient,
        package: packageData,
        notes,
        status: SHIPMENT_STATUS.PENDING,
        tracking_history: [
          {
            status: SHIPMENT_STATUS.PENDING,
            description: "Envío registrado",
            location: sender.city,
            updated_by: userId,
            date: new Date()
          }
        ]
      });
    } catch (error) {
      if (error.code === 11000) {
        throw new ConflictError(
          "No se pudo generar un número de seguimiento único"
        );
      }

      throw error;
    }
  }

  async getShipmentById(id, actor) { 
    const shipment = await shipmentsRepository.findById(id);

    if (!getActorId(actor)) {
  throw new ForbiddenError("Usuario no autenticado"); 
    }

    if (!shipment) {
      throw new NotFoundError("Envío no encontrado");
    }

    assertShipmentAccess(shipment, actor);

    return shipment;
  }

  async getShipments(filters = {}, actor) {
    const page = Number(filters.page ?? 1);
    const limit = Number(filters.limit ?? 10);

    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > MAX_PAGE_SIZE
    ) {
      throw new ValidationError(
        `La paginación debe tener página positiva y límite entre 1 y ${MAX_PAGE_SIZE}`
      );
    }

    const query = {
      page,
      limit,
      status: filters.status
    };

    if (!isAdmin(actor)) {
      query.user = getActorId(actor);
    } else if (filters.user) {
      query.user = filters.user;
    }

    return shipmentsRepository.findAll(query);
  }

  async updateShipment(id, updateData, actor) {
    const shipment = await shipmentsRepository.findById(id);

    if (!shipment) {
      throw new NotFoundError("Envío no encontrado");
    }

    assertShipmentAccess(shipment, actor);

    if (!isAdmin(actor) && shipment.status !== SHIPMENT_STATUS.PENDING) {
      throw new InvalidStateError(
        "Solo se pueden modificar envíos pendientes"
      );
    }

    const allowedFields = [
      "sender",
      "recipient",
      "package",
      "notes"
    ];

    const dataToUpdate = {};

    for (const field of allowedFields) {
      if (updateData[field] !== undefined) {
        dataToUpdate[field] = updateData[field];
      }
    }

    if (Object.keys(dataToUpdate).length === 0) {
      throw new ValidationError(
        "No hay campos válidos para actualizar"
      );
    }

    const updatedShipment = await shipmentsRepository.updateById(
      id,
      dataToUpdate
    );

    return updatedShipment;
  }

  async updateShipmentStatus(id, newStatus, details = {}, actor) {
    if (!isAdmin(actor)) {
      throw new ForbiddenError(
        "Solo los administradores pueden actualizar estados"
      );
    }

    if (!Object.values(SHIPMENT_STATUS).includes(newStatus)) {
      throw new ValidationError("El estado indicado no es válido");
    }

    const shipment = await shipmentsRepository.findById(id);

    if (!shipment) {
      throw new NotFoundError("Envío no encontrado");
    }

    const currentStatus = shipment.status;

    const validNextStates = allowedTransitions[currentStatus] ?? [];

    if (!validNextStates.includes(newStatus)) {
      throw new InvalidStateError(
        `No se puede cambiar el estado de ${currentStatus} a ${newStatus}`
      );
    }

    const trackingEvent = {
      status: newStatus,
      description: details.description || `Estado actualizado a ${newStatus}`,
      location: details.location,
      updated_by: getActorId(actor),
      date: new Date()
    };

    const updateOperations = {
      $set: {
        status: newStatus
      },
      $push: {
        tracking_history: trackingEvent
      }
    };

    if (newStatus === SHIPMENT_STATUS.DELIVERED) {
      updateOperations.$set["delivery.delivered_at"] = new Date();
      updateOperations.$set["delivery.received_by"] = details.received_by;
    }

    return shipmentsRepository.updateById(id, updateOperations);
  }

  async getTracking(trackingNumber) {
    if (!trackingNumber || !trackingNumber.trim()) {
      throw new ValidationError(
        "El número de seguimiento es obligatorio"
      );
    }

    const shipment = await shipmentsRepository.findByTrackingNumber(
      trackingNumber
    );

    if (!shipment) {
      throw new NotFoundError("No se encontró el envío solicitado");
    }

    // No exponemos datos privados del remitente o destinatario.
    return {
      tracking_number: shipment.tracking_number,
      status: shipment.status,
      recipient: {
        city: shipment.recipient.city,
        region: shipment.recipient.region
      },
      tracking_history: shipment.tracking_history.map((event) => ({
        status: event.status,
        description: event.description,
        location: event.location,
        date: event.date
      })),
      delivery: {
        carrier: shipment.delivery?.carrier,
        estimated_date: shipment.delivery?.estimated_date,
        delivered_at: shipment.delivery?.delivered_at
      }
    };
  }


async deleteShipment(id, actor) {
  const shipment = await shipmentsRepository.findById(id);

  if (!shipment) {
    throw new NotFoundError("Envío no encontrado");
  }

  assertShipmentAccess(shipment, actor);

  if (!isAdmin(actor) && shipment.status !== SHIPMENT_STATUS.PENDING) {
    throw new InvalidStateError(
      "Solo se pueden eliminar envíos pendientes"
    );
  }

  return shipmentsRepository.deleteById(id);
}

}

export default new ShipmentsService();
