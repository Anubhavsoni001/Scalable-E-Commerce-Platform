require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const cartRoutes = require('./routes/cartRoutes');
const { errorHandler } = require('../../shared/middleware/errorHandler');
const { createLogger } = require('../../shared/logger');
const { setupMetrics } = require('../../shared/metrics');

const app = express();
const PORT = process.env.PORT || 3003;
const logger = createLogger('cart-service');
const { register: metricsRegistry, metricsMiddleware } = setupMetrics('cart_service');

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('combined'));
app.use(metricsMiddleware);

// Routes
app.use('/api/cart', cartRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({
    service: 'cart-service',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Metrics endpoint
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', metricsRegistry.contentType);
  res.end(await metricsRegistry.metrics());
});

// Error handler
app.use(errorHandler);

app.listen(PORT, '0.0.0.0', () => {
  logger.info(`Cart Service running on port ${PORT}`);
});

module.exports = app;
