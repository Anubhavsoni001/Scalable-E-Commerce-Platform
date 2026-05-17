require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const notificationRoutes = require('./routes/notificationRoutes');
const notificationController = require('./controllers/notificationController');
const { errorHandler } = require('../../shared/middleware/errorHandler');
const { createLogger } = require('../../shared/logger');
const { setupMetrics } = require('../../shared/metrics');
const rabbitmq = require('../../shared/rabbitmq');

const app = express();
const PORT = process.env.PORT || 3006;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://mongodb:27017/ecommerce_notifications';
const logger = createLogger('notification-service');
const { register: metricsRegistry, metricsMiddleware } = setupMetrics('notification_service');

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('combined'));
app.use(metricsMiddleware);

// Routes
app.use('/api/notifications', notificationRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({
    service: 'notification-service',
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

// Start
const startServer = async () => {
  try {
    await mongoose.connect(MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    logger.info('Connected to MongoDB');

    // Connect to RabbitMQ and subscribe to events
    try {
      await rabbitmq.connect();
      logger.info('Connected to RabbitMQ');

      // Subscribe to events
      await rabbitmq.subscribeMessage(
        'ecommerce',
        'notification_order_created',
        'order.created',
        notificationController.handleOrderCreated
      );
      await rabbitmq.subscribeMessage(
        'ecommerce',
        'notification_payment_processed',
        'payment.processed',
        notificationController.handlePaymentProcessed
      );
      await rabbitmq.subscribeMessage(
        'ecommerce',
        'notification_order_status',
        'order.status_updated',
        notificationController.handleOrderStatusUpdated
      );

      logger.info('Subscribed to RabbitMQ events');
    } catch (error) {
      logger.warn('RabbitMQ connection failed, continuing without messaging:', error.message);
    }

    app.listen(PORT, '0.0.0.0', () => {
      logger.info(`Notification Service running on port ${PORT}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

module.exports = app;
