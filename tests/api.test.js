import { expect } from "chai";
import request from "supertest";
import {
  access,
  readdir,
  symlink,
  unlink,
  mkdir,
  rm
} from "node:fs/promises";
import path from "node:path";

import { startTestEnvironment } from "./helpers/test-environment.js";

describe("ShipNow API - Pruebas de integración", function () {
  this.timeout(120000);

  let app;
  let close;
  let agent;

  let ownerAgent;
  let otherAgent;
  let adminAgent;

  let ownerShipment;

  let User;
  let hashPassword;

  const testUser = {
    first_name: "Usuario",
    last_name: "Prueba",
    email: "usuario.prueba@shipnow.test",
    password: "ShipNow_Test_2026!"
  };

  before(async function () {
    const environment = await startTestEnvironment();

    app = environment.app;
    close = environment.close;

    agent = request.agent(app);
  });

  after(async function () {
    if (close) {
      await close();
    }
  });

  // =====================================================
  // HEALTH CHECK
  // =====================================================

  describe("Health Check", function () {
    it("Debe responder HTTP 200 cuando la API y MongoDB están operativas", async function () {
      const response = await request(app)
        .get("/api/health");

      expect(response.status).to.equal(200);
      expect(response.body.status).to.equal("ok");
      expect(response.body.database.status).to.equal("connected");
    });
  });

  // =====================================================
  // REGISTRO DE USUARIOS
  // =====================================================

  describe("Registro de usuarios", function () {
    it("Debe registrar un usuario correctamente", async function () {
      const response = await request(app)
        .post("/api/sessions/register")
        .send(testUser);

      expect(response.status).to.equal(201);
      expect(response.body.status).to.equal("success");
      expect(response.body.data).to.have.property("_id");
      expect(response.body.data.email).to.equal(testUser.email);
      expect(response.body.data.role).to.equal("user");
      expect(response.body.data).to.not.have.property("password");
    });

    it("No debe permitir registrar un correo duplicado", async function () {
      const response = await request(app)
        .post("/api/sessions/register")
        .send(testUser);

      expect(response.status).to.equal(409);
      expect(response.body.status).to.equal("error");
    });

    it("No debe permitir registrar un usuario sin datos obligatorios", async function () {
      const response = await request(app)
        .post("/api/sessions/register")
        .send({
          first_name: "Usuario"
        });

      expect(response.status).to.equal(400);
      expect(response.body.status).to.equal("error");
    });

    it("No debe permitir contraseñas de menos de 8 caracteres", async function () {
      const response = await request(app)
        .post("/api/sessions/register")
        .send({
          ...testUser,
          email: "password.corto@shipnow.test",
          password: "1234567"
        });

      expect(response.status).to.equal(400);
      expect(response.body.status).to.equal("error");
    });

    it("No debe permitir que un usuario se registre como administrador", async function () {
      const response = await request(app)
        .post("/api/sessions/register")
        .send({
          ...testUser,
          email: "intento.admin@shipnow.test",
          role: "admin"
        });

      expect(response.status).to.equal(201);
      expect(response.body.data.role).to.equal("user");
    });
  });

  // =====================================================
  // INICIO DE SESIÓN
  // =====================================================

  describe("Inicio de sesión", function () {
    it("Debe iniciar sesión y generar una cookie JWT", async function () {
      const response = await agent
        .post("/api/sessions/login")
        .send({
          email: testUser.email,
          password: testUser.password
        });

      expect(response.status).to.equal(200);
      expect(response.body.status).to.equal("success");
      expect(response.body.data.user.email).to.equal(testUser.email);
      expect(response.body.data.user).to.not.have.property("password");

      const cookies = response.headers["set-cookie"];

      expect(cookies).to.be.an("array");

      const tokenCookie = cookies.find(cookie =>
        cookie.startsWith("token=")
      );

      expect(tokenCookie).to.exist;
      expect(tokenCookie.toLowerCase()).to.include("httponly");
    });

    it("Debe rechazar credenciales incorrectas", async function () {
      const response = await request(app)
        .post("/api/sessions/login")
        .send({
          email: testUser.email,
          password: "ContraseñaIncorrecta"
        });

      expect(response.status).to.equal(401);
    });
  });

  // =====================================================
  // SESIÓN AUTENTICADA
  // =====================================================

  describe("Sesión autenticada", function () {
    it("Debe devolver los datos del usuario autenticado", async function () {
      const response = await agent
        .get("/api/sessions/current");

      expect(response.status).to.equal(200);
      expect(response.body.status).to.equal("success");
      expect(response.body.data.email).to.equal(testUser.email);
      expect(response.body.data).to.not.have.property("password");
    });

    it("Debe rechazar consultas sin autenticación", async function () {
      const response = await request(app)
        .get("/api/sessions/current");

      expect(response.status).to.equal(401);
    });
  });

  // =====================================================
  // CIERRE DE SESIÓN
  // =====================================================

  describe("Cierre de sesión", function () {
    it("Debe cerrar la sesión correctamente", async function () {
      const response = await agent
        .post("/api/sessions/logout");

      expect(response.status).to.equal(200);
      expect(response.body.status).to.equal("success");
    });

    it("No debe permitir consultar la sesión después del cierre", async function () {
      const response = await agent
        .get("/api/sessions/current");

      expect(response.status).to.equal(401);
    });
  });

  // =====================================================
  // GESTIÓN DE ENVÍOS
  // =====================================================

  describe("Gestión de envíos", function () {
    const otherCredentials = {
      first_name: "Segundo",
      last_name: "Usuario",
      email: "segundo.usuario@shipnow.test",
      password: "ShipNow_Test_2026!"
    };

    const shipmentData = {
      sender: {
        name: "Remitente de prueba",
        phone: "+56911111111",
        email: "remitente@shipnow.test",
        address: "Av. Libertad 100",
        city: "Viña del Mar",
        region: "Valparaíso"
      },

            recipient: {
        name: "Destinatario de prueba",
        phone: "+56922222222",
        email: "destinatario@shipnow.test",
        address: "Av. Perú 200",
        city: "Valparaíso",
        region: "Valparaíso"
      },

      package: {
        description: "Paquete de prueba",
        weight_kg: 2.5
      },

      notes: "Envío creado durante las pruebas"
    };

    before(async function () {
      const userModule = await import("../src/models/User.js");
      const hashModule = await import("../src/utils/hash.js");

      User = userModule.default;
      hashPassword = hashModule.hashPassword;

      // Usuario propietario
      ownerAgent = request.agent(app);

      await ownerAgent
        .post("/api/sessions/login")
        .send({
          email: testUser.email,
          password: testUser.password
        })
        .expect(200);

      // Segundo usuario
      await request(app)
        .post("/api/sessions/register")
        .send(otherCredentials)
        .expect(201);

      otherAgent = request.agent(app);

      await otherAgent
        .post("/api/sessions/login")
        .send({
          email: otherCredentials.email,
          password: otherCredentials.password
        })
        .expect(200);

      // Crear administrador directamente en la base temporal
      const hashedPassword = await hashPassword(
        "ShipNow_Admin_2026!"
      );

      await User.create({
        first_name: "Administrador",
        last_name: "Prueba",
        email: "admin.prueba@shipnow.test",
        password: hashedPassword,
        role: "admin"
      });

      adminAgent = request.agent(app);

      await adminAgent
        .post("/api/sessions/login")
        .send({
          email: "admin.prueba@shipnow.test",
          password: "ShipNow_Admin_2026!"
        })
        .expect(200);
    });

    it("Debe rechazar la creación de envíos sin autenticación", async function () {
      const response = await request(app)
        .post("/api/shipments")
        .send(shipmentData);

      expect(response.status).to.equal(401);
    });

    it("Debe crear un envío para el usuario autenticado", async function () {
      const response = await ownerAgent
        .post("/api/shipments")
        .send(shipmentData);

      expect(response.status).to.equal(201);
      expect(response.body.status).to.equal("success");
      expect(response.body.data).to.have.property("_id");
      expect(response.body.data.tracking_number).to.be.a("string");
      expect(response.body.data.status).to.equal("pending");

      ownerShipment = response.body.data;
    });

    it("No debe crear un envío sin remitente, destinatario o paquete", async function () {
      const response = await ownerAgent
        .post("/api/shipments")
        .send({
          sender: shipmentData.sender
        });

      expect(response.status).to.equal(400);
    });

    it("Debe permitir al propietario consultar sus envíos", async function () {
      const response = await ownerAgent
        .get("/api/shipments");

      expect(response.status).to.equal(200);
      expect(response.body.data.shipments).to.be.an("array");
      expect(response.body.data.shipments).to.have.lengthOf.at.least(1);
    });

    it("Debe permitir consultar un envío propio", async function () {
      const response = await ownerAgent
        .get(`/api/shipments/${ownerShipment._id}`);

      expect(response.status).to.equal(200);
      expect(response.body.data._id).to.equal(ownerShipment._id);
    });

    it("No debe permitir consultar el envío de otro usuario", async function () {
      const otherResponse = await otherAgent
        .post("/api/shipments")
        .send(shipmentData);

      expect(otherResponse.status).to.equal(201);

      const otherShipment = otherResponse.body.data;

      const response = await ownerAgent
        .get(`/api/shipments/${otherShipment._id}`);

      expect(response.status).to.equal(403);
    });

    it("Debe permitir consultar el seguimiento públicamente", async function () {
      const response = await request(app)
        .get(
          `/api/shipments/tracking/${ownerShipment.tracking_number}`
        );

      expect(response.status).to.equal(200);

      expect(response.body.data.tracking_number)
        .to.equal(ownerShipment.tracking_number);

      expect(response.body.data.recipient).to.not.have.property("name");
      expect(response.body.data.recipient).to.not.have.property("phone");
      expect(response.body.data.recipient).to.not.have.property("email");
      expect(response.body.data.recipient).to.not.have.property("address");
    });

    it("Debe permitir al propietario modificar un envío pendiente", async function () {
      const response = await ownerAgent
        .patch(`/api/shipments/${ownerShipment._id}`)
        .send({
          notes: "Observaciones actualizadas mediante pruebas"
        });

      expect(response.status).to.equal(200);

      expect(response.body.data.notes)
        .to.equal("Observaciones actualizadas mediante pruebas");
    });

    it("Debe impedir que un usuario actualice el estado de un envío", async function () {
      const response = await ownerAgent
        .patch(`/api/shipments/${ownerShipment._id}/status`)
        .send({
          status: "processing"
        });

      expect(response.status).to.equal(403);
    });

    it("Debe permitir al administrador cambiar el estado del envío", async function () {
      const response = await adminAgent
        .patch(`/api/shipments/${ownerShipment._id}/status`)
        .send({
          status: "processing",
          description: "Paquete en preparación",
          location: "Viña del Mar"
        });

      expect(response.status).to.equal(200);
      expect(response.body.data.status).to.equal("processing");
    });

    it("Debe impedir que el propietario modifique un envío que ya no está pendiente", async function () {
      const response = await ownerAgent
        .patch(`/api/shipments/${ownerShipment._id}`)
        .send({
          notes: "Intento de modificación"
        });

      expect(response.status).to.equal(409);
    });

    it("Debe impedir que el propietario elimine un envío que ya está en procesamiento", async function () {
      const response = await ownerAgent
        .delete(`/api/shipments/${ownerShipment._id}`);

      expect(response.status).to.equal(409);
    });

    it("Debe permitir al propietario eliminar un envío pendiente", async function () {
      const response = await ownerAgent
        .post("/api/shipments")
        .send({
          ...shipmentData,
          notes: "Envío pendiente para prueba de eliminación"
        });

      expect(response.status).to.equal(201);

      const shipmentId = response.body.data._id;

      const deleteResponse = await ownerAgent
        .delete(`/api/shipments/${shipmentId}`);

      expect(deleteResponse.status).to.equal(200);
    });

    it("Debe permitir al administrador eliminar un envío en procesamiento", async function () {
      const response = await adminAgent
        .delete(`/api/shipments/${ownerShipment._id}`);

      expect(response.status).to.equal(200);
    });
  });

  // =====================================================
  // CARGA Y GESTIÓN DE ARCHIVOS (UPLOADS)
  // =====================================================

  describe("Carga y gestión de archivos (Uploads)", function () {
    let ownerUserId;
    let otherUserId;
    let uploadShipment;

    let uploadedUserFileId;
    let uploadedUserFilePath;

    let Upload;

    const validPdf = Buffer.from(
      "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF"
    );

    const shipmentDataForUpload = {
      sender: {
        name: "Remitente Upload",
        phone: "+56911111111",
        email: "remitente.upload@shipnow.test",
        address: "Av. Libertad 100",
        city: "Viña del Mar",
                region: "Valparaíso"
      },

      recipient: {
        name: "Destinatario Upload",
        phone: "+56922222222",
        email: "destinatario.upload@shipnow.test",
        address: "Av. Perú 200",
        city: "Valparaíso",
        region: "Valparaíso"
      },

      package: {
        description: "Paquete para prueba de comprobante",
        weight_kg: 1.5
      }
    };

    before(async function () {
      const uploadModule = await import("../src/models/Upload.js");
      Upload = uploadModule.default;

      // Obtener los identificadores de los usuarios de prueba.
      const ownerResponse = await ownerAgent
        .get("/api/sessions/current")
        .expect(200);

      const otherResponse = await otherAgent
        .get("/api/sessions/current")
        .expect(200);

      ownerUserId = ownerResponse.body.data._id;
      otherUserId = otherResponse.body.data._id;

      // Crear un envío exclusivo para probar los comprobantes.
      const shipmentResponse = await ownerAgent
        .post("/api/shipments")
        .send(shipmentDataForUpload)
        .expect(201);

      uploadShipment = shipmentResponse.body.data;
    });

    // -----------------------------------------------------
    // AUTENTICACIÓN
    // -----------------------------------------------------

    it("No debe permitir cargar archivos sin autenticación", async function () {
      const response = await request(app)
        .post("/api/uploads")
        .field("related_model", "User")
        .field("related_id", ownerUserId)
        .field("upload_type", "user_document");

      expect(response.status).to.equal(401);
    });

    // -----------------------------------------------------
    // CARGA DE ARCHIVOS
    // -----------------------------------------------------

    it("Debe permitir al usuario cargar un documento PDF propio", async function () {
      const response = await ownerAgent
        .post("/api/uploads")
        .field("related_model", "User")
        .field("related_id", ownerUserId)
        .field("upload_type", "user_document")
        .attach("file", validPdf, {
          filename: "documento-identidad.pdf",
          contentType: "application/pdf"
        });

      expect(response.status).to.equal(201);
      expect(response.body.status).to.equal("success");
      expect(response.body.data).to.have.property("_id");
      expect(response.body.data.original_name)
        .to.equal("documento-identidad.pdf");
      expect(response.body.data.mime_type)
        .to.equal("application/pdf");
      expect(response.body.data).to.not.have.property("storage_path");

      uploadedUserFileId = response.body.data._id;

      const savedUpload = await Upload.findById(uploadedUserFileId);

      expect(savedUpload).to.exist;

      uploadedUserFilePath = savedUpload.storage_path;
    });

    it("Debe aceptar un PDF válido cuyo tamaño sea inferior al límite de 5 MB", async function () {
      const largeValidPdf = Buffer.concat([
        Buffer.from("%PDF-1.4\n"),
        Buffer.alloc(1024 * 1024, 0x41),
        Buffer.from("\n%%EOF")
      ]);

      const response = await ownerAgent
        .post("/api/uploads")
        .field("related_model", "User")
        .field("related_id", ownerUserId)
        .field("upload_type", "user_document")
        .attach("file", largeValidPdf, {
          filename: "documento-1mb.pdf",
          contentType: "application/pdf"
        });

      expect(response.status).to.equal(201);
      expect(response.body.status).to.equal("success");
      expect(response.body.data.size).to.equal(largeValidPdf.length);
    });

    it("Debe permitir consultar los archivos propios", async function () {
      const response = await ownerAgent
        .get(`/api/uploads/User/${ownerUserId}`);

      expect(response.status).to.equal(200);
      expect(response.body.status).to.equal("success");
      expect(response.body.data).to.be.an("array");
      expect(response.body.data.length).to.be.greaterThan(0);

      response.body.data.forEach((upload) => {
        expect(upload).to.not.have.property("storage_path");
      });
    });

    it("No debe permitir consultar los archivos de otro usuario", async function () {
      const response = await otherAgent
        .get(`/api/uploads/User/${ownerUserId}`);

      expect(response.status).to.equal(403);
      expect(response.body.status).to.equal("error");
    });

    it("No debe permitir cargar documentos en el perfil de otro usuario", async function () {
      const response = await ownerAgent
        .post("/api/uploads")
        .field("related_model", "User")
        .field("related_id", otherUserId)
        .field("upload_type", "user_document")
        .attach("file", validPdf, {
          filename: "documento-ajeno.pdf",
          contentType: "application/pdf"
        });

      expect(response.status).to.equal(403);
      expect(response.body.status).to.equal("error");
    });

    it("Debe permitir cargar un comprobante PDF asociado a un envío propio", async function () {
      const response = await ownerAgent
        .post("/api/uploads")
        .field("related_model", "Shipment")
        .field("related_id", uploadShipment._id)
        .field("upload_type", "shipment_receipt")
        .attach("file", validPdf, {
          filename: "comprobante-envio.pdf",
          contentType: "application/pdf"
        });

      expect(response.status).to.equal(201);
      expect(response.body.status).to.equal("success");
      expect(response.body.data.upload_type)
        .to.equal("shipment_receipt");
      expect(response.body.data.related_model)
        .to.equal("Shipment");
      expect(response.body.data).to.not.have.property("storage_path");
    });

    // -----------------------------------------------------
    // VALIDACIÓN DE ARCHIVOS
    // -----------------------------------------------------

    it("Debe rechazar archivos con tipos MIME no permitidos", async function () {
      const response = await ownerAgent
        .post("/api/uploads")
        .field("related_model", "User")
        .field("related_id", ownerUserId)
        .field("upload_type", "user_document")
        .attach("file", Buffer.from("Contenido de texto"), {
          filename: "documento.txt",
          contentType: "text/plain"
        });

      expect(response.status).to.equal(400);
      expect(response.body.status).to.equal("error");
      expect(response.body.error.code).to.equal("INVALID_FILE_TYPE");
    });

    it("Debe rechazar un archivo cuyo contenido no coincide con su MIME declarado", async function () {
      const response = await ownerAgent
        .post("/api/uploads")
        .field("related_model", "User")
        .field("related_id", ownerUserId)
        .field("upload_type", "user_document")
        .attach("file", Buffer.from("Esto no es realmente un PDF"), {
          filename: "archivo-falso.pdf",
          contentType: "application/pdf"
        });

      expect(response.status).to.equal(400);
      expect(response.body.status).to.equal("error");
      expect(response.body.error.code).to.equal("INVALID_FILE_TYPE");
    });

    it("Debe rechazar una solicitud que no incluya un archivo", async function () {
      const response = await ownerAgent
        .post("/api/uploads")
        .field("related_model", "User")
        .field("related_id", ownerUserId)
        .field("upload_type", "user_document");

      expect(response.status).to.equal(400);
      expect(response.body.status).to.equal("error");
      expect(response.body.error.code).to.equal("FILE_REQUIRED");
    });

    it("Debe rechazar archivos superiores a 5 MB y eliminar los archivos temporales", async function () {
      const uploadDirectory = path.resolve(process.env.UPLOAD_DIR);

      const filesBefore = await readdir(uploadDirectory);

      const oversizedPdf = Buffer.concat([
        Buffer.from("%PDF-1.4\n"),
        Buffer.alloc(5 * 1024 * 1024, 0x41),
        Buffer.from("\n%%EOF")
      ]);

      const response = await ownerAgent
        .post("/api/uploads")
        .field("related_model", "User")
        .field("related_id", ownerUserId)
        .field("upload_type", "user_document")
        .attach("file", oversizedPdf, {
          filename: "documento-superior-5mb.pdf",
          contentType: "application/pdf"
        });

      expect(response.status).to.equal(413);
      expect(response.body.status).to.equal("error");
      expect(response.body.error.code).to.equal("LIMIT_FILE_SIZE");
      expect(response.body.error.message)
        .to.equal("El archivo supera el tamaño máximo permitido");

      const filesAfter = await readdir(uploadDirectory);

      expect(filesAfter).to.deep.equal(filesBefore);
    });

    // -----------------------------------------------------
    // ELIMINACIÓN DE ARCHIVOS
    // -----------------------------------------------------

    it("No debe permitir que otro usuario elimine un archivo ajeno", async function () {
      const response = await otherAgent
        .delete(`/api/uploads/${uploadedUserFileId}`);

      expect(response.status).to.equal(403);
      expect(response.body.status).to.equal("error");

      const upload = await Upload.findById(uploadedUserFileId);

      expect(upload).to.exist;
    });

    it("Debe devolver 404 al intentar eliminar un archivo inexistente", async function () {
      const response = await ownerAgent
        .delete("/api/uploads/000000000000000000000000");

      expect(response.status).to.equal(404);
      expect(response.body.status).to.equal("error");
      expect(response.body.error.code).to.equal("RESOURCE_NOT_FOUND");
    });

    // -----------------------------------------------------
    // VALIDACIÓN DE SEGURIDAD DE RUTAS FÍSICAS
    // -----------------------------------------------------

    it("Debe rechazar rutas de archivos fuera del directorio de uploads", async function () {
      const upload = await Upload.findById(uploadedUserFileId);
      const originalPath = upload.storage_path;

      try {
        await Upload.findByIdAndUpdate(uploadedUserFileId, {
          storage_path: path.resolve("package.json")
        });

        const response = await ownerAgent
          .delete(`/api/uploads/${uploadedUserFileId}`);

        expect(response.status).to.equal(400);
        expect(response.body.status).to.equal("error");
        expect(response.body.error.code).to.equal("VALIDATION_ERROR");

        const uploadStillExists = await Upload.findById(uploadedUserFileId);
        expect(uploadStillExists).to.exist;
      } finally {
        await Upload.findByIdAndUpdate(uploadedUserFileId, {
          storage_path: originalPath
        });
      }
    });

    it("Debe rechazar archivos físicos inexistentes", async function () {
      const upload = await Upload.findById(uploadedUserFileId);
      const originalPath = upload.storage_path;

      const missingPath = path.join(
        path.resolve(process.env.UPLOAD_DIR),
        "archivo-inexistente.pdf"
      );

      try {
        await Upload.findByIdAndUpdate(uploadedUserFileId, {
          storage_path: missingPath
        });

        const response = await ownerAgent
          .delete(`/api/uploads/${uploadedUserFileId}`);

        expect(response.status).to.equal(404);
        expect(response.body.status).to.equal("error");
        expect(response.body.error.code).to.equal("RESOURCE_NOT_FOUND");

        const uploadStillExists = await Upload.findById(uploadedUserFileId);
        expect(uploadStillExists).to.exist;
      } finally {
        await Upload.findByIdAndUpdate(uploadedUserFileId, {
          storage_path: originalPath
        });
      }
    });

    it("Debe rechazar enlaces simbólicos dentro del directorio de uploads", async function () {
      const upload = await Upload.findById(uploadedUserFileId);
      const originalPath = upload.storage_path;

      const uploadDirectory = path.resolve(process.env.UPLOAD_DIR);
      const symbolicLinkPath = path.join(
        uploadDirectory,
        "enlace-simbolico-test.pdf"
      );

      let linkCreated = false;

      try {
        await symlink(path.resolve("package.json"), symbolicLinkPath);
        linkCreated = true;

        await Upload.findByIdAndUpdate(uploadedUserFileId, {
          storage_path: symbolicLinkPath
        });

        const response = await ownerAgent
          .delete(`/api/uploads/${uploadedUserFileId}`);

        expect(response.status).to.equal(400);
        expect(response.body.status).to.equal("error");
        expect(response.body.error.code).to.equal("VALIDATION_ERROR");

        const uploadStillExists = await Upload.findById(uploadedUserFileId);
        expect(uploadStillExists).to.exist;
      } catch (error) {
        if (["EPERM", "EACCES", "ENOTSUP", "ENOSYS"].includes(error.code)) {
          this.skip();
        }
        throw error;
      } finally {
        await Upload.findByIdAndUpdate(uploadedUserFileId, {
          storage_path: originalPath
        });

        if (linkCreated) {
          await unlink(symbolicLinkPath);
        }
      }
    });

    it("Debe rechazar directorios en lugar de archivos físicos", async function () {
      const upload = await Upload.findById(uploadedUserFileId);
      const originalPath = upload.storage_path;

      const directoryPath = path.join(
        path.resolve(process.env.UPLOAD_DIR),
        "directorio-test"
      );

      try {
        await mkdir(directoryPath);

        await Upload.findByIdAndUpdate(uploadedUserFileId, {
          storage_path: directoryPath
        });

        const response = await ownerAgent
          .delete(`/api/uploads/${uploadedUserFileId}`);

        expect(response.status).to.equal(400);
        expect(response.body.status).to.equal("error");
        expect(response.body.error.code).to.equal("VALIDATION_ERROR");

        const uploadStillExists = await Upload.findById(uploadedUserFileId);
        expect(uploadStillExists).to.exist;
      } finally {
        await Upload.findByIdAndUpdate(uploadedUserFileId, {
          storage_path: originalPath
        });

        await rm(directoryPath, {
          recursive: true,
          force: true
        });
      }
    });

    it("Debe permitir al propietario eliminar su archivo físico y registro de MongoDB", async function () {
      const response = await ownerAgent
        .delete(`/api/uploads/${uploadedUserFileId}`);

      expect(response.status).to.equal(200);
      expect(response.body.status).to.equal("success");
      expect(response.body.message)
        .to.equal("Archivo eliminado correctamente");

      // Comprobar que el registro ya no existe en MongoDB.
      const deletedUpload = await Upload.findById(uploadedUserFileId);

      expect(deletedUpload).to.equal(null);

      // Comprobar que el archivo físico ya no existe.
      let physicalFileExists = true;

      try {
        await access(uploadedUserFilePath);
      } catch (error) {
        if (error.code === "ENOENT") {
          physicalFileExists = false;
        } else {
          throw error;
        }
      }

      expect(physicalFileExists).to.equal(false);
    });
  });
});