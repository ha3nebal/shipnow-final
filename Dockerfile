
# Imagen base de Node.js
FROM node:22-alpine

# Directorio de trabajo
WORKDIR /app

# Copiar archivos de dependencias
COPY package*.json ./

# Instalar solamente dependencias de producción
RUN npm ci --omit=dev

# Crear directorios necesarios
RUN mkdir -p /app/uploads /app/logs \
    && chown -R node:node /app

# Copiar el código fuente
COPY --chown=node:node src ./src

# Ejecutar como usuario no privilegiado
USER node

# Puerto de la API
EXPOSE 8080

# Comprobación de salud
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:8080/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

# Iniciar ShipNow
CMD ["node", "src/server.js"]
