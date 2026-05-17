const { v4: uuidv4 } = require('uuid');
const Payment = require('../models/Payment');
const { ApiError, asyncHandler } = require('../../../shared/middleware/errorHandler');
const rabbitmq = require('../../../shared/rabbitmq');

/**
 * Mock payment gateway processor
 * In production, this would integrate with Stripe/PayPal SDK
 */
const processPaymentGateway = async (paymentDetails) => {
  // Simulate processing delay
  await new Promise((resolve) => setTimeout(resolve, 500));

  // Simulate 95% success rate
  const isSuccess = Math.random() > 0.05;

  if (isSuccess) {
    return {
      success: true,
      transactionId: `txn_${uuidv4().replace(/-/g, '').substring(0, 24)}`,
      gateway: 'stripe_mock',
      message: 'Payment processed successfully',
      timestamp: new Date().toISOString(),
    };
  } else {
    return {
      success: false,
      gateway: 'stripe_mock',
      message: 'Payment declined by card issuer',
      errorCode: 'card_declined',
      timestamp: new Date().toISOString(),
    };
  }
};

/**
 * Process a payment
 */
const processPayment = asyncHandler(async (req, res) => {
  const { orderId, amount, currency = 'USD', method, metadata } = req.body;
  const userId = req.user.id;

  if (!orderId || !amount || !method) {
    throw new ApiError(400, 'Order ID, amount, and payment method are required');
  }

  // Check for duplicate payment
  const existingPayment = await Payment.findOne({
    orderId,
    status: 'completed',
  });

  if (existingPayment) {
    throw new ApiError(409, 'Payment already processed for this order');
  }

  // Create payment record
  const payment = await Payment.create({
    orderId,
    userId,
    amount,
    currency,
    method,
    status: 'processing',
    metadata,
  });

  // Process through gateway
  const gatewayResponse = await processPaymentGateway({
    amount,
    currency,
    method,
  });

  if (gatewayResponse.success) {
    payment.status = 'completed';
    payment.transactionId = gatewayResponse.transactionId;
    payment.gatewayResponse = gatewayResponse;
  } else {
    payment.status = 'failed';
    payment.failureReason = gatewayResponse.message;
    payment.gatewayResponse = gatewayResponse;
  }

  await payment.save();

  // Publish payment event
  try {
    await rabbitmq.publishMessage('ecommerce', 'payment.processed', {
      paymentId: payment._id,
      orderId,
      userId,
      status: payment.status,
      amount,
      transactionId: payment.transactionId,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Failed to publish payment event:', error.message);
  }

  res.status(payment.status === 'completed' ? 200 : 402).json({
    success: payment.status === 'completed',
    message: gatewayResponse.message,
    data: {
      payment: {
        id: payment._id,
        orderId: payment.orderId,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status,
        transactionId: payment.transactionId,
        createdAt: payment.createdAt,
      },
    },
  });
});

/**
 * Get payment status by order ID
 */
const getPaymentByOrder = asyncHandler(async (req, res) => {
  const payment = await Payment.findOne({ orderId: req.params.orderId }).sort({ createdAt: -1 });

  if (!payment) {
    throw new ApiError(404, 'Payment not found for this order');
  }

  // Verify ownership
  if (payment.userId !== req.user.id && req.user.role !== 'admin') {
    throw new ApiError(403, 'Access denied');
  }

  res.json({ success: true, data: { payment } });
});

/**
 * Process refund
 */
const processRefund = asyncHandler(async (req, res) => {
  const { orderId, amount, reason } = req.body;

  const payment = await Payment.findOne({ orderId, status: 'completed' });

  if (!payment) {
    throw new ApiError(404, 'No completed payment found for this order');
  }

  const refundAmount = amount || payment.amount;

  if (refundAmount > payment.amount - payment.refundAmount) {
    throw new ApiError(400, 'Refund amount exceeds available balance');
  }

  // Process refund through gateway (mock)
  await new Promise((resolve) => setTimeout(resolve, 300));

  payment.refundAmount += refundAmount;
  payment.status = payment.refundAmount >= payment.amount ? 'refunded' : 'partially_refunded';
  payment.gatewayResponse.refund = {
    amount: refundAmount,
    reason,
    timestamp: new Date().toISOString(),
    refundId: `ref_${uuidv4().replace(/-/g, '').substring(0, 24)}`,
  };

  await payment.save();

  // Publish refund event
  try {
    await rabbitmq.publishMessage('ecommerce', 'payment.refunded', {
      paymentId: payment._id,
      orderId,
      refundAmount,
      status: payment.status,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Failed to publish refund event:', error.message);
  }

  res.json({
    success: true,
    message: `Refund of $${refundAmount} processed successfully`,
    data: { payment },
  });
});

module.exports = { processPayment, getPaymentByOrder, processRefund };
