# Scalable E-Commerce Platform

A microservices-based e-commerce platform built with Node.js and Docker.

## Architecture

Client -> API Gateway (Nginx) -> Microservices -> DBs
Events flow through RabbitMQ.

## Microservices
- **User Service** (Port 3001) - Registration, JWT auth, profiles. Uses MongoDB.
- **Product Service** (Port 3002) - Catalog, inventory. Uses MongoDB.
- **Cart Service** (Port 3003) - Shopping cart. Uses Redis.
- **Order Service** (Port 3004) - Order placement. Uses MongoDB.
- **Payment Service** (Port 3005) - Mock payment processing. Uses MongoDB.
- **Notification Service** (Port 3006) - Async email/SMS notifications. Uses MongoDB.

## Tech Stack
- Node.js / Express
- MongoDB & Redis
- Docker & Docker Compose
- RabbitMQ for events
- Nginx API Gateway
- Prometheus + Grafana (Monitoring)
- ELK Stack (Logging)
- Consul (Service Discovery)

## Setup

Make sure you have Docker installed.

```bash
# setup env
cp .env.example .env

# start everything (takes a few mins on first run)
docker compose up -d --build

# or use the helper script
./scripts/deploy.sh start
```

## Monitoring / Dashboards
- Grafana: http://localhost:3000 (admin / admin123)
- RabbitMQ: http://localhost:15672 (guest / guest)
- Kibana: http://localhost:5601

## API Usage Examples

Everything routes through the API gateway on port 80.

```bash
# register
curl -X POST http://localhost/api/users/register \
  -H "Content-Type: application/json" \
  -d '{"firstName":"Test","lastName":"User","email":"test@example.com","password":"password123"}'

# login
curl -X POST http://localhost/api/users/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# get products
curl http://localhost/api/products

# add to cart (needs token from login)
curl -X POST http://localhost/api/cart/items \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"productId":"<id>","quantity":1}'
```

## TODOs / Future Improvements
- Add Kubernetes deployment manifests
- Implement proper rate limiting per IP in Nginx
- Add integration with real Stripe API (currently mocked)
- Better error handling if Redis drops connection
