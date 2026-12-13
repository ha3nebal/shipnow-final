
import swaggerJsdoc from "swagger-jsdoc";

const options = {
  definition: {
    openapi: "3.0.3",

    info: {
      title: "ShipNow API",
      version: "1.0.0",
      description:
        "API REST para gestión de usuarios, envíos, seguimiento y comprobantes de entrega.",
      contact: {
        name: "ShipNow API"
      }
    },

    servers: [
  {
    url: process.env.SWAGGER_SERVER_URL || "http://localhost:8080",
    description:
      process.env.NODE_ENV === "production"
        ? "ShipNow API - Servidor de producción"
        : "Servidor local de desarrollo"
  }
],

    tags: [
      { name: "Health", description: "Estado de la API" },
      { name: "Sessions", description: "Autenticación y sesiones" },
      { name: "Users", description: "Gestión de usuarios" },
      { name: "Shipments", description: "Gestión de envíos" },
      { name: "Uploads", description: "Carga y consulta de archivos" },
      { name: "Mocks", description: "Generación de datos de prueba" }
    ],

    components: {
      securitySchemes: {
        cookieAuth: {
          type: "apiKey",
          in: "cookie",
          name: "token",
          description: "JWT almacenado en cookie httpOnly"
        },
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT"
        }
      },

      schemas: {
        User: {
          type: "object",
          properties: {
            _id: {
              type: "string",
              example: "64f123456789abcdef123456"
            },
            first_name: {
              type: "string",
              example: "Juan"
            },
            last_name: {
              type: "string",
              example: "Contreras"
            },
            email: {
              type: "string",
              format: "email",
              example: "juan@shipnow.cl"
            },
            role: {
              type: "string",
              enum: ["user", "admin"],
              example: "user"
            },
            active: {
              type: "boolean",
              example: true
            }
          }
        },

        Shipment: {
          type: "object",
          properties: {
            _id: {
              type: "string"
            },
            tracking_number: {
              type: "string",
              example: "SN-1797032776647-AB52F0D2"
            },
            user: {
              type: "string",
              description: "ID del usuario propietario"
            },
            sender: {
              $ref: "#/components/schemas/Contact"
            },
            recipient: {
              $ref: "#/components/schemas/Contact"
            },
            package: {
              type: "object",
              properties: {
                description: {
                  type: "string"
                },
                weight_kg: {
                  type: "number",
                  minimum: 0.01
                }
              }
            },
            status: {
              type: "string",
              enum: [
                "pending",
                "processing",
                "in_transit",
                "delivered",
                "cancelled"
              ]
            }
          }
        },

        Contact: {
          type: "object",
          properties: {
            name: { type: "string" },
            phone: { type: "string" },
            email: { type: "string", format: "email" },
            address: { type: "string" },
            city: { type: "string" },
            region: { type: "string" },
            postal_code: { type: "string" },
            country: { type: "string" }
          }
        },

        Upload: {
          type: "object",
          properties: {
            _id: { type: "string" },
            original_name: { type: "string" },
            stored_name: { type: "string" },
            mime_type: {
              type: "string",
              enum: [
                "application/pdf",
                "image/jpeg",
                "image/png",
                "image/webp"
              ]
            },
            size: {
              type: "number",
              example: 142
            },
            upload_type: {
              type: "string",
              enum: ["user_document", "shipment_receipt"]
            },
            related_model: {
              type: "string",
              enum: ["User", "Shipment"]
            },
            related_id: {
              type: "string"
            }
          }
        },

        ErrorResponse: {
          type: "object",
          properties: {
            status: {
              type: "string",
              example: "error"
            },
            error: {
              type: "object",
              properties: {
                code: {
                  type: "string",
                  example: "RESOURCE_NOT_FOUND"
                },
                message: {
                  type: "string",
                  example: "Recurso no encontrado"
                }
              }
            }
          }
        }
      }
    },

    paths: {
      "/api/health": {
        get: {
          tags: ["Health"],
          summary: "Consultar estado de la API y MongoDB",
          responses: {
            200: {
              description: "Servicio disponible"
            },
            503: {
              description: "Base de datos no disponible"
            }
          }
        }
      },

      "/api/sessions/register": {
        post: {
          tags: ["Sessions"],
          summary: "Registrar usuario",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: [
                    "first_name",
                    "last_name",
                    "email",
                    "password"
                  ],
                  properties: {
                    first_name: { type: "string" },
                    last_name: { type: "string" },
                    email: {
                      type: "string",
                      format: "email"
                    },
                    password: {
                      type: "string",
                      minLength: 8
                    },
                    phone: { type: "string" }
                  }
                }
              }
            }
          },
          responses: {
            201: { description: "Usuario registrado" },
            400: { description: "Datos inválidos" },
            409: { description: "Correo duplicado" }
          }
        }
      },

      "/api/sessions/login": {
        post: {
          tags: ["Sessions"],
          summary: "Iniciar sesión",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["email", "password"],
                  properties: {
                    email: { type: "string" },
                    password: { type: "string" }
                  }
                }
              }
            }
          },
          responses: {
            200: {
              description: "Sesión iniciada y cookie JWT configurada"
            },
            401: {
              description: "Credenciales incorrectas"
            }
          }
        }
      },

      "/api/sessions/current": {
        get: {
          tags: ["Sessions"],
          summary: "Consultar usuario autenticado",
          security: [{ cookieAuth: [] }],
          responses: {
            200: { description: "Usuario autenticado" },
            401: { description: "No autenticado" }
          }
        }
      },

      "/api/sessions/logout": {
        post: {
          tags: ["Sessions"],
          summary: "Cerrar sesión",
          responses: {
            200: { description: "Sesión cerrada" }
          }
        }
      },

      "/api/users": {
        get: {
          tags: ["Users"],
          summary: "Listar usuarios",
          security: [{ cookieAuth: [] }],
          responses: {
            200: { description: "Usuarios obtenidos" },
            401: { description: "No autenticado" },
            403: { description: "Permisos insuficientes" }
          }
        }
      },

      "/api/users/{id}": {
        get: {
          tags: ["Users"],
          summary: "Consultar usuario por ID",
          security: [{ cookieAuth: [] }],
          parameters: [{
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" }
          }],
          responses: {
            200: { description: "Usuario encontrado" },
            404: { description: "Usuario no encontrado" }
          }
        },
        patch: {
          tags: ["Users"],
          summary: "Actualizar usuario",
          security: [{ cookieAuth: [] }],
          parameters: [{
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" }
          }],
          requestBody: {
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    first_name: { type: "string" },
                    last_name: { type: "string" },
                    email: { type: "string" },
                    phone: { type: "string" }
                  }
                }
              }
            }
          },
          responses: {
            200: { description: "Usuario actualizado" },
            403: { description: "Sin permisos" }
          }
        }
      },

      "/api/users/{id}/deactivate": {
        patch: {
          tags: ["Users"],
          summary: "Desactivar usuario",
          security: [{ cookieAuth: [] }],
          parameters: [{
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" }
          }],
          responses: {
            200: { description: "Usuario desactivado" },
            403: { description: "Sin permisos" }
          }
        }
      },

      "/api/shipments": {
        post: {
          tags: ["Shipments"],
          summary: "Crear envío",
          security: [{ cookieAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["sender", "recipient", "package"],
                  properties: {
                    sender: {
                      $ref: "#/components/schemas/Contact"
                    },
                    recipient: {
                      $ref: "#/components/schemas/Contact"
                    },
                    package: {
                      type: "object",
                      properties: {
                        description: { type: "string" },
                        weight_kg: { type: "number" }
                      }
                    },
                    notes: { type: "string" }
                  }
                }
              }
            }
          },
          responses: {
            201: { description: "Envío creado" },
            400: { description: "Datos inválidos" },
            401: { description: "No autenticado" }
          }
        },
        get: {
          tags: ["Shipments"],
          summary: "Listar envíos",
          security: [{ cookieAuth: [] }],
          parameters: [
            {
              name: "page",
              in: "query",
              schema: { type: "integer", default: 1 }
            },
            {
              name: "limit",
              in: "query",
              schema: { type: "integer", default: 10, maximum: 100 }
            },
            {
              name: "status",
              in: "query",
              schema: {
                type: "string",
                enum: [
                  "pending",
                  "processing",
                  "in_transit",
                  "delivered",
                  "cancelled"
                ]
              }
            }
          ],
          responses: {
            200: { description: "Listado de envíos" },
            401: { description: "No autenticado" }
          }
        }
      },

      "/api/shipments/tracking/{trackingNumber}": {
        get: {
          tags: ["Shipments"],
          summary: "Consultar seguimiento público",
          parameters: [{
            name: "trackingNumber",
            in: "path",
            required: true,
            schema: { type: "string" }
          }],
          responses: {
            200: { description: "Seguimiento encontrado" },
            404: { description: "Envío no encontrado" }
          }
        }
      },

      "/api/shipments/{id}": {
        get: {
          tags: ["Shipments"],
          summary: "Consultar envío por ID",
          security: [{ cookieAuth: [] }],
          parameters: [{
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" }
          }],
          responses: {
            200: { description: "Envío encontrado" },
            404: { description: "Envío no encontrado" }
          }
        },
        patch: {
          tags: ["Shipments"],
          summary: "Actualizar datos del envío",
          security: [{ cookieAuth: [] }],
          parameters: [{
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" }
          }],
          requestBody: {
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    sender: {
                      $ref: "#/components/schemas/Contact"
                    },
                    recipient: {
                      $ref: "#/components/schemas/Contact"
                    },
                    notes: { type: "string" }
                  }
                }
              }
            }
          },
          responses: {
            200: { description: "Envío actualizado" },
            403: { description: "Sin permisos" }
          }
        },
        delete: {
          tags: ["Shipments"],
          summary: "Eliminar envío",
          security: [{ cookieAuth: [] }],
          parameters: [{
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" }
          }],
          responses: {
            200: { description: "Envío eliminado" },
            403: { description: "Sin permisos" }
          }
        }
      },

      "/api/shipments/{id}/status": {
        patch: {
          tags: ["Shipments"],
          summary: "Actualizar estado del envío",
          security: [{ cookieAuth: [] }],
          parameters: [{
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" }
          }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["status"],
                  properties: {
                    status: {
                      type: "string",
                      enum: [
                        "pending",
                        "processing",
                        "in_transit",
                        "delivered",
                        "cancelled"
                      ]
                    },
                    description: { type: "string" },
                    location: { type: "string" },
                    received_by: { type: "string" }
                  }
                }
              }
            }
          },
          responses: {
            200: { description: "Estado actualizado" },
            403: { description: "Sin permisos" },
            409: { description: "Transición no permitida" }
          }
        }
      },

      "/api/uploads": {
        post: {
          tags: ["Uploads"],
          summary: "Subir documento o comprobante",
          security: [{ cookieAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "multipart/form-data": {
                schema: {
                  type: "object",
                  required: [
                    "file",
                    "related_model",
                    "related_id",
                    "upload_type"
                  ],
                  properties: {
                    file: {
                      type: "string",
                      format: "binary"
                    },
                    related_model: {
                      type: "string",
                      enum: ["User", "Shipment"]
                    },
                    related_id: { type: "string" },
                    upload_type: {
                      type: "string",
                      enum: [
                        "user_document",
                        "shipment_receipt"
                      ]
                    }
                  }
                }
              }
            }
          },
          responses: {
            201: { description: "Archivo cargado" },
            400: { description: "Archivo inválido" },
            401: { description: "No autenticado" },
            413: { description: "Archivo demasiado grande" }
          }
        }
      },

      "/api/uploads/{relatedModel}/{relatedId}": {
        get: {
          tags: ["Uploads"],
          summary: "Consultar archivos relacionados",
          security: [{ cookieAuth: [] }],
          parameters: [
            {
              name: "relatedModel",
              in: "path",
              required: true,
              schema: {
                type: "string",
                enum: ["User", "Shipment"]
              }
            },
            {
              name: "relatedId",
              in: "path",
              required: true,
              schema: { type: "string" }
            }
          ],
          responses: {
            200: { description: "Archivos obtenidos" },
            403: { description: "Sin permisos" }
          }
        }
      },

      "/api/mocks/users": {
        post: {
          tags: ["Mocks"],
          summary: "Generar usuarios ficticios",
          requestBody: {
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    count: {
                      type: "integer",
                      minimum: 1,
                      maximum: 100,
                      default: 5
                    }
                  }
                }
              }
            }
          },
          responses: {
            201: { description: "Usuarios generados" },
            400: { description: "Cantidad inválida" },
            403: { description: "Endpoint interno deshabilitado" }
          }
        }
      },

      "/api/mocks/shipments": {
        post: {
          tags: ["Mocks"],
          summary: "Generar envíos ficticios",
          requestBody: {
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    count: {
                      type: "integer",
                      minimum: 1,
                      maximum: 100,
                      default: 5
                    }
                  }
                }
              }
            }
          },
          responses: {
            201: { description: "Envíos generados" },
            400: { description: "Cantidad inválida" },
            403: { description: "Endpoint interno deshabilitado" }
          }
        }
      }
    }
  },

  apis: []
};

const swaggerSpec = swaggerJsdoc(options);

export default swaggerSpec;
