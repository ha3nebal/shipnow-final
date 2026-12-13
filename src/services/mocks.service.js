
import { randomUUID, randomInt } from "node:crypto";

import usersRepository from "../repositories/users.repository.js";
import shipmentsRepository from "../repositories/shipments.repository.js";

import { hashPassword } from "../utils/hash.js";

import {
  USER_ROLES,
  SHIPMENT_STATUS,
  MAX_MOCK_COUNT
} from "../constants/index.js";

import {
  InvalidMockCountError,
  ValidationError
} from "../utils/errors.js";

const firstNames = [
  "Juan", "Pedro", "Camila", "Valentina",
  "Diego", "Francisca", "Matías", "Daniela"
];

const lastNames = [
  "González", "Muñoz", "Rojas", "Díaz",
  "Pérez", "Soto", "Contreras", "Silva"
];

const cities = [
  "Viña del Mar", "Valparaíso", "Santiago",
  "Concepción", "La Serena", "Temuco"
];

const packages = [
  "Documentos",
  "Ropa",
  "Artículos electrónicos",
  "Libros",
  "Accesorios"
];

const randomItem = (items) =>
  items[randomInt(0, items.length)];

const validateCount = (count) => {
  const parsedCount = Number(count);

  if (
    !Number.isInteger(parsedCount) ||
    parsedCount < 1 ||
    parsedCount > MAX_MOCK_COUNT
  ) {
    throw new InvalidMockCountError(
      `La cantidad debe ser un número entero entre 1 y ${MAX_MOCK_COUNT}`
    );
  }

  return parsedCount;
};

class MocksService {
  async generateUsers(count = 5) {
    const quantity = validateCount(count);

    const password = await hashPassword("ShipNow_Mock_2026!");

    const users = [];

    for (let i = 0; i < quantity; i++) {
      const first_name = randomItem(firstNames);
      const last_name = randomItem(lastNames);

      const user = await usersRepository.create({
        first_name,
        last_name,
        email: `mock_${randomUUID()}@shipnow.test`,
        password,
        role: USER_ROLES.USER,
        active: true
      });

      users.push({
        _id: user._id,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        role: user.role
      });
    }

    return {
      total: users.length,
      users
    };
  }

  async generateShipments(count = 5) {
    const quantity = validateCount(count);

    const result = await usersRepository.findAll({
      page: 1,
      limit: MAX_MOCK_COUNT,
      active: true
    });

    if (!result.users.length) {
      throw new ValidationError(
        "Debes crear al menos un usuario antes de generar envíos"
      );
    }

    const shipments = [];

    for (let i = 0; i < quantity; i++) {
      const user = randomItem(result.users);

      const senderCity = randomItem(cities);
      const recipientCity = randomItem(
        cities.filter((city) => city !== senderCity)
      );

      const shipment = await shipmentsRepository.create({
        tracking_number:
          `SN-MOCK-${Date.now()}-${randomUUID().slice(0, 8).toUpperCase()}`,

        user: user._id,

        sender: {
          name: `${user.first_name} ${user.last_name}`,
          phone: "+56912345678",
          email: user.email,
          address: "Avenida Principal 100",
          city: senderCity,
          region: "Chile",
          country: "Chile"
        },

        recipient: {
          name: `${randomItem(firstNames)} ${randomItem(lastNames)}`,
          phone: "+56987654321",
          email: `recipient_${randomUUID()}@shipnow.test`,
          address: "Calle Comercial 200",
          city: recipientCity,
          region: "Chile",
          country: "Chile"
        },

        package: {
          description: randomItem(packages),
          weight_kg: randomInt(1, 20)
        },

        status: SHIPMENT_STATUS.PENDING,

        tracking_history: [
          {
            status: SHIPMENT_STATUS.PENDING,
            description: "Envío creado mediante generación de datos mock",
            location: senderCity
          }
        ]
      });

      shipments.push(shipment);
    }

    return {
      total: shipments.length,
      shipments
    };
  }
}

export default new MocksService();
