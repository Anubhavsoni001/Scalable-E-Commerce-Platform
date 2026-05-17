FROM node:18-alpine

WORKDIR /app/services/order-service

COPY services/shared /app/services/shared
COPY services/order-service/package*.json ./

RUN npm install --production

COPY services/order-service/ ./

RUN mkdir -p /var/log/order-service

ENV NODE_PATH=/app/services/order-service/node_modules

EXPOSE 3004

HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:3004/health || exit 1

CMD ["node", "src/index.js"]
