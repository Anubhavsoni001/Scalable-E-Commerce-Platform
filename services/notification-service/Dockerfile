FROM node:18-alpine

WORKDIR /app/services/notification-service

COPY services/shared /app/services/shared
COPY services/notification-service/package*.json ./

RUN npm install --production

COPY services/notification-service/ ./

RUN mkdir -p /var/log/notification-service

ENV NODE_PATH=/app/services/notification-service/node_modules

EXPOSE 3006

HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:3006/health || exit 1

CMD ["node", "src/index.js"]
