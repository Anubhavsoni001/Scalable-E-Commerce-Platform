const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const { verifyToken } = require('../../../shared/middleware/auth');

// Internal route (service-to-service)
router.post('/send', notificationController.sendNotification);

// Protected routes
router.get('/', verifyToken, notificationController.getNotifications);
router.put('/:id/read', verifyToken, notificationController.markAsRead);

module.exports = router;
