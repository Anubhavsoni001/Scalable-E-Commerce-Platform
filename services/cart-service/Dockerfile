FROM node:18-alpine

WORKDIR /app/services/cart-service

COPY services/shared /app/services/shared
COPY services/cart-service/package*.json ./

RUN npm install --production

COPY services/cart-service/ ./

RUN mkdir -p /var/log/cart-service

ENV NODE_PATH=/app/services/cart-service/node_modules

EXPOSE 3003

HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:3003/health || exit 1

CMD ["node", "src/index.js"]
