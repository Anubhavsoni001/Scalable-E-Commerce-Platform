FROM node:18-alpine

WORKDIR /app/services/payment-service

COPY services/shared /app/services/shared
COPY services/payment-service/package*.json ./

RUN npm install --production

COPY services/payment-service/ ./

RUN mkdir -p /var/log/payment-service

ENV NODE_PATH=/app/services/payment-service/node_modules

EXPOSE 3005

HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:3005/health || exit 1

CMD ["node", "src/index.js"]
