const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { verifyToken, requireAdmin } = require('../../../shared/middleware/auth');

// All order routes require authentication
router.use(verifyToken);

router.post('/', orderController.placeOrder);
router.get('/', orderController.getOrders);
router.get('/:id', orderController.getOrderById);
router.put('/:id/status', requireAdmin, orderController.updateOrderStatus);
router.delete('/:id', orderController.cancelOrder);

module.exports = router;
