const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { verifyToken } = require('../../../shared/middleware/auth');

router.use(verifyToken);

router.post('/process', paymentController.processPayment);
router.get('/:orderId', paymentController.getPaymentByOrder);
router.post('/refund', paymentController.processRefund);

module.exports = router;
