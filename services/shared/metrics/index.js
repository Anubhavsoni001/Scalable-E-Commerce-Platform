const promClient = require('prom-client');

/**
 * Setup Prometheus metrics collection for a service
 */
const setupMetrics = (serviceName) => {
  // Create a Registry
  const register = new promClient.Registry();

  // Add default metrics (CPU, memory, etc.)
  promClient.collectDefaultMetrics({
    register,
    prefix: `${serviceName}_`,
  });

  // Custom metrics
  const httpRequestDuration = new promClient.Histogram({
    name: `${serviceName}_http_request_duration_seconds`,
    help: 'Duration of HTTP requests in seconds',
    labelNames: ['method', 'route', 'status_code'],
    buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5],
    registers: [register],
  });

  const httpRequestTotal = new promClient.Counter({
    name: `${serviceName}_http_requests_total`,
    help: 'Total number of HTTP requests',
    labelNames: ['method', 'route', 'status_code'],
    registers: [register],
  });

  const activeConnections = new promClient.Gauge({
    name: `${serviceName}_active_connections`,
    help: 'Number of active connections',
    registers: [register],
  });

  // Middleware to track request metrics
  const metricsMiddleware = (req, res, next) => {
    const start = Date.now();
    activeConnections.inc();

    res.on('finish', () => {
      const duration = (Date.now() - start) / 1000;
      const route = req.route ? req.route.path : req.path;
      
      httpRequestDuration.observe(
        { method: req.method, route, status_code: res.statusCode },
        duration
      );
      httpRequestTotal.inc(
        { method: req.method, route, status_code: res.statusCode }
      );
      activeConnections.dec();
    });

    next();
  };

  return { register, metricsMiddleware, httpRequestDuration, httpRequestTotal, activeConnections };
};

module.exports = { setupMetrics };
