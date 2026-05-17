FROM node:18-alpine

WORKDIR /app/services/product-service

COPY services/shared /app/services/shared
COPY services/product-service/package*.json ./

RUN npm install --production

COPY services/product-service/ ./

RUN mkdir -p /var/log/product-service

ENV NODE_PATH=/app/services/product-service/node_modules

EXPOSE 3002

HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:3002/health || exit 1

CMD ["node", "src/index.js"]
