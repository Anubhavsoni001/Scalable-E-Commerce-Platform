FROM node:18-alpine

WORKDIR /app/services/user-service

COPY services/shared /app/services/shared
COPY services/user-service/package*.json ./

RUN npm install --production

COPY services/user-service/ ./

RUN mkdir -p /var/log/user-service

# Allow shared modules to resolve deps from this service's node_modules
ENV NODE_PATH=/app/services/user-service/node_modules

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:3001/health || exit 1

CMD ["node", "src/index.js"]
