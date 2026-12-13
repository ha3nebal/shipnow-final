# ShipNow — API REST para gestión de envíos y entregas

API REST desarrollada con **Node.js, Express y MongoDB Atlas** para gestionar usuarios, autenticación, envíos, seguimiento y documentos asociados. Implementa arquitectura por capas, autorización por roles y propiedad de recursos, validaciones, logging estructurado, documentación Swagger, pruebas automatizadas y despliegue mediante Docker.

> Proyecto final — Curso Backend de Coderhouse.

---

## 1. Características principales

- Registro, inicio y cierre de sesión.
- Autenticación con Passport Local/JWT.
- JWT almacenado en cookie con atributos `httpOnly`, `Secure` y `SameSite`.
- Hash de contraseñas mediante bcryptjs.
- Roles `user` y `admin`.
- Autorización por rol y propiedad del recurso.
- Gestión de envíos y números de seguimiento únicos.
- Seguimiento público e historial de movimientos.
- Paginación y filtros.
- Carga de documentos con Multer.
- Validación de MIME, tamaño y firma/contenido de archivos.
- Metadatos de archivos persistidos en MongoDB.
- Eliminación de archivos físicos y registros asociados.
- Manejo centralizado de errores.
- Logging estructurado con Winston.
- Documentación interactiva Swagger/OpenAPI.
- Seguridad HTTP con Helmet, CORS y rate limiting.
- Validación de configuración con Zod.
- Health check de API y conexión a MongoDB.
- Docker Compose y volúmenes persistentes.
- MongoDB Atlas como base de datos.

## 2. Tecnologías

| Área | Tecnología |
|---|---|
| Runtime y servidor | Node.js, Express |
| Base de datos y ODM | MongoDB Atlas, Mongoose |
| Autenticación | Passport, JWT, bcryptjs |
| Seguridad HTTP | Helmet, CORS, express-rate-limit |
| Validación | Zod |
| Archivos | Multer |
| Logging | Winston |
| Documentación | Swagger / OpenAPI |
| Pruebas | Mocha, Chai, Supertest, MongoDB Memory Server |
| Contenedores | Docker, Docker Compose |

## 3. Arquitectura

El flujo principal sigue el patrón:

```text
Cliente HTTP
    |
  Routes
    |
Controllers
    |
  Services
    |
Repositories
    |
Models (Mongoose)
    |
MongoDB Atlas
```

- **Routes:** definen endpoints y middlewares.
- **Controllers:** gestionan solicitudes y respuestas HTTP.
- **Services:** implementan reglas de negocio, validaciones y permisos.
- **Repositories:** encapsulan el acceso a datos.
- **Models:** definen esquemas y modelos Mongoose.
- **Middlewares:** resuelven autenticación, autorización, logging, archivos y errores.

## 4. Estructura del proyecto

```text
shipnow-final/
├── src/
│   ├── config/
│   ├── constants/
│   ├── controllers/
│   ├── dao/
│   ├── docs/
│   ├── middlewares/
│   ├── models/
│   ├── repositories/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── app.js
│   └── server.js
├── tests/
│   ├── helpers/
│   └── api.test.js
├── uploads/
├── logs/
├── .dockerignore
├── .env.example
├── .gitignore
├── Dockerfile
├── docker-compose.yml
├── package.json
└── package-lock.json
```

## 5. Requisitos

- Node.js 20 o superior y npm.
- Instancia de MongoDB Atlas y URI de conexión.
- Para contenedores: Docker Desktop y Docker Compose.

## 6. Instalación y configuración local

Instalar dependencias:

```bash
npm install
```

Crear un archivo `.env` en la raíz usando `.env.example` como referencia. Configurar, como mínimo, `MONGODB_URI` y `JWT_SECRET`.

No compartir ni versionar `.env`: contiene credenciales y secretos y debe permanecer excluido mediante `.gitignore`.

### Variables de entorno

Plantilla de `.env.example`:

```env
PORT=8080
NODE_ENV=development
MONGODB_URI=mongodb+srv://usuario:password@cluster.mongodb.net/shipnow
JWT_SECRET=replace_with_a_secret_of_at_least_32_characters
LOG_LEVEL=info
UPLOAD_DIR=uploads
MAX_FILE_SIZE_MB=5
CORS_ORIGIN=http://localhost:3000
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100
INTERNAL_ENDPOINTS_ENABLED=false
```

| Variable | Descripción |
|---|---|
| `PORT` | Puerto HTTP. |
| `NODE_ENV` | Entorno (`development`, `test` o `production`). |
| `MONGODB_URI` | URI de MongoDB Atlas. |
| `JWT_SECRET` | Secreto JWT robusto, de al menos 32 caracteres. |
| `LOG_LEVEL` | Nivel mínimo de Winston. |
| `UPLOAD_DIR` | Directorio de almacenamiento. |
| `MAX_FILE_SIZE_MB` | Tamaño máximo por archivo, en MB. |
| `CORS_ORIGIN` | Origen permitido por CORS. |
| `RATE_LIMIT_WINDOW_MS` | Ventana temporal del rate limiter. |
| `RATE_LIMIT_MAX` | Máximo de solicitudes por ventana. |
| `INTERNAL_ENDPOINTS_ENABLED` | Habilita/deshabilita endpoints internos; debe ser `false` en producción. |

La configuración se centraliza en `src/config/index.js` y se valida mediante Zod al iniciar.

## 7. Ejecución

```bash
npm run dev       # Desarrollo con nodemon
npm start         # Inicio normal
npm test          # Suite automatizada
npm run test:watch
```

Puerto predeterminado: `8080` (configurable mediante `PORT`).

## 8. Docker

La aplicación se ejecuta con Docker Compose y utiliza **MongoDB Atlas**. Compose no inicia una instancia local de MongoDB.

Con `.env` configurado:

```bash
docker compose up -d --build
```

Consultar contenedores y logs:

```bash
docker ps
docker compose logs -f api
```

Comprobar el health check:

```bash
curl http://localhost:8080/api/health
```

Detener los servicios:

```bash
docker compose down
```

Detener y eliminar también los volúmenes persistentes:

```bash
docker compose down -v
```

> `docker compose down -v` elimina los volúmenes de archivos y logs. Utilizarlo solo si se desea borrar esos datos.

### Configuración del contenedor

- Imagen base `node:22-alpine`.
- Dependencias de producción instaladas con `npm ci --omit=dev`.
- Ejecución como usuario no privilegiado `node`.
- Puerto `8080`.
- Política de reinicio `unless-stopped`.
- Health check HTTP sobre `/api/health`.
- Volúmenes persistentes para `/app/uploads` y `/app/logs`.
- `NODE_ENV=production`.
- Endpoints internos deshabilitados.

Las credenciales se suministran en tiempo de ejecución y no deben incorporarse al Dockerfile ni al repositorio.

## 9. Documentación Swagger

Con la API iniciada, abrir:

[http://localhost:8080/api/docs](http://localhost:8080/api/docs)

Swagger UI permite consultar contratos, parámetros, cuerpos de solicitud y respuestas, además de ejecutar operaciones mediante **Try it out**.

La URL del servidor documentado puede configurarse con `SWAGGER_SERVER_URL`; si no se define, se utiliza `http://localhost:8080`.

## 10. Endpoints principales

Swagger en `/api/docs` contiene los esquemas, parámetros y respuestas detalladas.

### Salud

| Método | Endpoint | Descripción |
|---|---|---|
| `GET` | `/api/health` | Estado de la API y conexión a MongoDB. |

### Sesiones

| Método | Endpoint | Descripción |
|---|---|---|
| `POST` | `/api/sessions/register` | Registrar usuario. |
| `POST` | `/api/sessions/login` | Iniciar sesión y establecer cookie JWT. |
| `GET` | `/api/sessions/current` | Consultar usuario autenticado. |
| `POST` | `/api/sessions/logout` | Limpiar la cookie de sesión. |

### Usuarios

Todas las rutas requieren autenticación JWT. Las operaciones administrativas requieren el rol correspondiente.

| Método | Endpoint | Descripción |
|---|---|---|
| `GET` | `/api/users` | Listar usuarios (administrador). |
| `GET` | `/api/users/:id` | Consultar perfil propio o autorizado. |
| `PATCH` | `/api/users/:id` | Actualizar campos permitidos del perfil propio o autorizado. |
| `PATCH` | `/api/users/:id/deactivate` | Desactivar usuario (administrador). |

### Envíos

| Método | Endpoint | Descripción |
|---|---|---|
| `GET` | `/api/shipments` | Listar envíos según permisos. |
| `POST` | `/api/shipments` | Crear envío. |
| `GET` | `/api/shipments/tracking/:trackingNumber` | Consultar seguimiento público. |
| `GET` | `/api/shipments/:id` | Consultar envío propio o autorizado. |
| `PATCH` | `/api/shipments/:id` | Actualizar información permitida. |
| `PATCH` | `/api/shipments/:id/status` | Actualizar estado (administrador). |
| `DELETE` | `/api/shipments/:id` | Eliminar envío según propiedad y estado. |

### Archivos

Todas las rutas requieren autenticación JWT.

| Método | Endpoint | Descripción |
|---|---|---|
| `POST` | `/api/uploads` | Subir archivo mediante `multipart/form-data`, campo `file`. |
| `GET` | `/api/uploads/:relatedModel/:relatedId` | Consultar archivos asociados, sujeto a permisos. |
| `DELETE` | `/api/uploads/:id` | Eliminar archivo propio o autorizado. |

Los endpoints internos de mocks están protegidos y deben permanecer deshabilitados en producción.

## 11. Modelos de datos

### User

Representa a los usuarios registrados. Incluye nombre, apellido, correo único, contraseña con hash, rol, teléfono, estado de actividad y marcas de tiempo.

Roles disponibles: `user` y `admin`. El registro público asigna el rol `user`; el cliente no puede autoasignarse privilegios administrativos.

### Shipment

Representa un envío e incluye remitente, destinatario, paquete, usuario propietario, número de seguimiento único, estado, historial de movimientos, información de entrega, notas y marcas de tiempo.

Estados definidos:

- `pending`
- `processing`
- `in_transit`
- `delivered`
- `cancelled`

### Upload

Registra metadatos del archivo: nombre original, nombre almacenado, ruta, MIME, tamaño, tipo de carga, usuario que lo subió y referencia al recurso relacionado.

## 12. Autenticación y seguridad

- Contraseñas almacenadas mediante hash con `bcryptjs`; nunca se devuelven en respuestas.
- Passport implementa estrategias Local y JWT.
- El JWT se almacena en cookie con atributos `httpOnly`, `secure` y `sameSite`.
- Las rutas protegidas validan la sesión.
- Los servicios comprueban roles y propiedad de usuarios, envíos y archivos.
- Las operaciones administrativas están restringidas por rol.
- Helmet establece cabeceras de seguridad.
- CORS restringe orígenes según configuración.
- `express-rate-limit` limita la frecuencia de solicitudes.
- Las variables de entorno se validan al iniciar.

**HTTPS:** la cookie utiliza el atributo `Secure`; en producción, la API debe publicarse detrás de HTTPS.

**Logout y revocación:** logout limpia la cookie del cliente. No revoca criptográficamente un JWT que haya sido copiado previamente; ese token conserva validez hasta expirar, salvo que se implemente un mecanismo adicional de revocación.

## 13. Seguimiento de envíos

El endpoint público `GET /api/shipments/tracking/:trackingNumber` permite consultar un envío sin iniciar sesión. La respuesta incluye número de seguimiento, estado, ciudad y región del destinatario, historial de movimientos e información de entrega disponible.

El endpoint limita los datos expuestos y no devuelve correo, teléfono ni dirección completa del destinatario.

## 14. Carga de archivos con Multer

Tipos MIME permitidos:

- `application/pdf`
- `image/jpeg`
- `image/png`
- `image/webp`

El tamaño máximo se configura mediante `MAX_FILE_SIZE_MB` (por defecto, 5 MB).

Controles implementados:

- Límite de tamaño y cantidad de archivos.
- Lista permitida de tipos MIME.
- Nombre de almacenamiento generado mediante UUID.
- Validación de firma/contenido además del MIME declarado.
- Metadatos asociados al usuario y recurso en MongoDB.
- Validación de rutas dentro del directorio autorizado.
- Rechazo de rutas externas, archivos inexistentes y directorios.
- Eliminación del archivo físico y de sus metadatos al borrar un upload.

En Docker, los archivos se guardan en `/app/uploads`, montado sobre un volumen persistente.

## 15. Manejo de errores

El middleware global normaliza errores de aplicación, validación, Mongoose, identificadores inválidos, duplicados, JWT, Multer, JSON mal formado y rutas inexistentes.

La respuesta mantiene una estructura JSON consistente:

```json
{
  "status": "error",
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "Ruta no encontrada"
  }
}
```

Entre los errores de dominio se incluyen `NotFoundError`, `ValidationError`, `UnauthorizedError`, `ForbiddenError`, `ConflictError`, `InvalidStateError`, `FileRequiredError` e `InvalidFileTypeError`.

## 16. Logging con Winston

Winston genera registros JSON estructurados:

```text
logs/
├── combined.log
└── error.log
```

- `combined.log`: actividad general y registros de distintos niveles.
- `error.log`: errores de nivel `error`.

El middleware registra método HTTP, ruta, código de estado, duración e IP. En desarrollo también se habilita salida por consola.

Los errores controlados HTTP 400, 403 y 404 se registran como `warn` en `combined.log`; por ello `error.log` puede permanecer vacío si no se producen errores de nivel `error`.

En Docker, los logs se guardan en el volumen montado en `/app/logs`.

## 17. Pruebas automatizadas

La suite utiliza Mocha, Chai, Supertest y MongoDB Memory Server para aislar las pruebas de la base de datos de desarrollo.

Ejecutar:

```bash
npm test
```

### Resultado validado

| Resultado | Cantidad |
|---|---:|
| Aprobadas | 43 |
| Pendientes | 1 |
| Fallidas | 0 |

La prueba pendiente corresponde a la creación de enlaces simbólicos dentro del directorio de uploads, omitida en el entorno Windows utilizado para la ejecución por restricciones de permisos del sistema operativo. Las demás pruebas finalizaron sin fallos.

### Áreas cubiertas

- Health check.
- Registro y validación de usuarios.
- Hash de contraseñas.
- Login, cookies, sesión y logout.
- Autenticación y autorización.
- Propiedad de envíos y seguimiento público.
- Transiciones de estado y eliminación.
- Carga de archivos.
- Validación de MIME, contenido y tamaño.
- Seguridad de rutas físicas.
- Eliminación de archivos y metadatos.

## 18. Pruebas manuales realizadas en Docker

Se ejecutaron pruebas contra el contenedor real mediante `curl` y Swagger.

### Autenticación y usuarios

| Prueba | Resultado |
|---|---|
| Registro de usuario | HTTP 201 |
| Login | HTTP 200 |
| Consulta de sesión autenticada | HTTP 200 |
| Consulta sin autenticación | HTTP 401 |
| Logout y limpieza de cookie | HTTP 200 |
| Acceso al perfil propio | HTTP 200 |
| Acceso al perfil ajeno | HTTP 403 |
| Actualización del perfil propio | HTTP 200 |
| Actualización del perfil ajeno | HTTP 403 |
| Listado de usuarios como usuario estándar | HTTP 403 |

Durante estas pruebas se corrigió `users.routes.js` para aplicar autenticación JWT a todas las rutas del módulo.

### Envíos

| Prueba | Resultado |
|---|---|
| Crear envío sin autenticación | HTTP 401 |
| Crear envío autenticado | HTTP 201 |
| Listar envíos propios | HTTP 200 |
| Consultar envío por ID | HTTP 200 |
| Seguimiento público sin autenticación | HTTP 200 |
| Cambiar estado como usuario estándar | HTTP 403 |
| Actualizar notas del envío propio | HTTP 200 |
| Consultar envío de otro usuario | HTTP 403 |
| Eliminar envío propio en estado `pending` | HTTP 200 |
| Consultar envío eliminado | HTTP 404 |

### Archivos

| Prueba | Resultado |
|---|---|
| Cargar PDF válido | HTTP 201 |
| Consultar documentos propios | HTTP 200 |
| Consultar documentos de otro usuario | HTTP 403 |
| Eliminar documento propio | HTTP 200 |
| Consultar metadatos después de eliminar | Lista vacía |
| Verificar archivo físico en Docker | Archivo eliminado |

### Seguridad, errores y logging

| Prueba | Resultado |
|---|---|
| Acceder a mocks en producción | HTTP 403 |
| Solicitar ruta inexistente | HTTP 404 |
| Registro con datos inválidos | HTTP 400 |
| Registro de solicitudes en Winston | Correcto |
| Registro de errores controlados | Correcto |

## 19. Health check y estado final de Docker

Endpoint:

```http
GET /api/health
```

Ejemplo de respuesta:

```json
{
  "status": "ok",
  "environment": "production",
  "uptime": 1073.77,
  "timestamp": "2026-12-13T18:16:08.745Z",
  "database": {
    "status": "connected"
  }
}
```

`uptime` y `timestamp` cambian en cada solicitud.

Durante la validación final se comprobó:

| Comprobación | Resultado |
|---|---|
| Contenedor `shipnow-api` | Running |
| Health check Docker | Healthy |
| Usuario de ejecución | `node` |
| Política de reinicio | `unless-stopped` |
| Puerto publicado | `8080` |
| Respuesta del health check | HTTP 200 |
| MongoDB Atlas | Connected |

## 20. Consideraciones para producción

Antes de desplegar públicamente:

1. Configurar HTTPS y un dominio válido.
2. Definir un `JWT_SECRET` robusto, único y almacenado de forma segura.
3. Restringir `CORS_ORIGIN` a los orígenes reales del cliente.
4. Mantener `INTERNAL_ENDPOINTS_ENABLED=false`.
5. Ajustar límites de solicitudes al tráfico esperado.
6. Mantener MongoDB Atlas con credenciales y reglas de red restringidas.
7. Respaldar y supervisar los volúmenes de archivos y logs.
8. Configurar retención y rotación de logs.
9. Evaluar protección CSRF adicional según el despliegue y los orígenes del frontend.
10. Definir una estrategia de revocación JWT si se requiere invalidación inmediata de sesiones.

---

**ShipNow — API REST para gestión de envíos y entregas.**
