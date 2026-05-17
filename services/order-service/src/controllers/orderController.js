const Order = require('../models/Order');
const axios = require('axios');
const { ApiError, asyncHandler } = require('../../../shared/middleware/errorHandler');
const rabbitmq = require('../../../shared/rabbitmq');

const CART_SERVICE_URL = process.env.CART_SERVICE_URL || 'http://cart-service:3003';
const PAYMENT_SERVICE_URL = process.env.PAYMENT_SERVICE_URL || 'http://payment-service:3005';
const PRODUCT_SERVICE_URL = process.env.PRODUCT_SERVICE_URL || 'http://product-service:3002';

/**
 * Place a new order from cart
 */
const placeOrder = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { shippingAddress, billingAddress, paymentMethod } = req.body;

  if (!shippingAddress) {
    throw new ApiError(400, 'Shipping address is required');
  }

  // Get user's cart
  let cart;
  try {
    const cartResponse = await axios.get(`${CART_SERVICE_URL}/api/cart`, {
      headers: { Authorization: req.headers.authorization },
    });
    cart = cartResponse.data.data.cart;
  } catch (error) {
    throw new ApiError(400, 'Failed to retrieve cart');
  }

  if (!cart.items || cart.items.length === 0) {
    throw new ApiError(400, 'Cart is empty');
  }

  // Calculate totals
  const subtotal = cart.total;
  const tax = Math.round(subtotal * 0.08 * 100) / 100; // 8% tax
  const shippingCost = subtotal > 100 ? 0 : 9.99; // Free shipping over $100
  const total = Math.round((subtotal + tax + shippingCost) * 100) / 100;

  // Create order
  const order = await Order.create({
    userId,
    items: cart.items,
    shippingAddress,
    billingAddress: billingAddress || shippingAddress,
    subtotal,
    tax,
    shippingCost,
    total,
    status: 'pending',
    paymentStatus: 'pending',
  });

  // Reserve inventory for each item
  for (const item of cart.items) {
    try {
      await axios.put(`${PRODUCT_SERVICE_URL}/api/inventory`, {
        productId: item.productId,
        quantity: item.quantity,
        action: 'reserve',
      });
    } catch (error) {
      console.error(`Failed to reserve inventory for product ${item.productId}:`, error.message);
    }
  }

  // Clear the cart
  try {
    await axios.delete(`${CART_SERVICE_URL}/api/cart`, {
      headers: { Authorization: req.headers.authorization },
    });
  } catch (error) {
    console.error('Failed to clear cart:', error.message);
  }

  // Publish order created event
  try {
    await rabbitmq.publishMessage('ecommerce', 'order.created', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      userId,
      total: order.total,
      items: order.items,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Failed to publish order event:', error.message);
  }

  res.status(201).json({
    success: true,
    message: 'Order placed successfully',
    data: { order },
  });
});

/**
 * Get user's order history
 */
const getOrders = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { page = 1, limit = 10, status } = req.query;

  const filter = { userId };
  if (status) filter.status = status;

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
    Order.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      orders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    },
  });
});

/**
 * Get order by ID
 */
const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  // Verify ownership (unless admin)
  if (order.userId !== req.user.id && req.user.role !== 'admin') {
    throw new ApiError(403, 'Access denied');
  }

  res.json({ success: true, data: { order } });
});

/**
 * Update order status (admin only)
 */
const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, trackingNumber, note } = req.body;

  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  // Validate status transition
  const validTransitions = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['processing', 'cancelled'],
    processing: ['shipped', 'cancelled'],
    shipped: ['delivered'],
    delivered: ['refunded'],
    cancelled: [],
    refunded: [],
  };

  if (!validTransitions[order.status]?.includes(status)) {
    throw new ApiError(400, `Cannot transition from ${order.status} to ${status}`);
  }

  order.status = status;
  if (trackingNumber) order.trackingNumber = trackingNumber;
  if (note) {
    order.statusHistory[order.statusHistory.length - 1].note = note;
  }

  // If cancelled, release inventory
  if (status === 'cancelled') {
    for (const item of order.items) {
      try {
        await axios.put(`${PRODUCT_SERVICE_URL}/api/inventory`, {
          productId: item.productId,
          quantity: item.quantity,
          action: 'release',
        });
      } catch (error) {
        console.error(`Failed to release inventory for ${item.productId}:`, error.message);
      }
    }
  }

  // If delivered, deduct inventory
  if (status === 'delivered') {
    for (const item of order.items) {
      try {
        await axios.put(`${PRODUCT_SERVICE_URL}/api/inventory`, {
          productId: item.productId,
          quantity: item.quantity,
          action: 'deduct',
        });
      } catch (error) {
        console.error(`Failed to deduct inventory for ${item.productId}:`, error.message);
      }
    }
  }

  await order.save();

  // Publish status update event
  try {
    await rabbitmq.publishMessage('ecommerce', 'order.status_updated', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      userId: order.userId,
      status: order.status,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Failed to publish order status event:', error.message);
  }

  res.json({
    success: true,
    message: `Order status updated to ${status}`,
    data: { order },
  });
});

/**
 * Cancel order
 */
const cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (order.userId !== req.user.id && req.user.role !== 'admin') {
    throw new ApiError(403, 'Access denied');
  }

  if (!['pending', 'confirmed'].includes(order.status)) {
    throw new ApiError(400, 'Order cannot be cancelled at this stage');
  }

  order.status = 'cancelled';

  // Release inventory
  for (const item of order.items) {
    try {
      await axios.put(`${PRODUCT_SERVICE_URL}/api/inventory`, {
        productId: item.productId,
        quantity: item.quantity,
        action: 'release',
      });
    } catch (error) {
      console.error(`Failed to release inventory for ${item.productId}:`, error.message);
    }
  }

  await order.save();

  res.json({
    success: true,
    message: 'Order cancelled successfully',
    data: { order },
  });
});

module.exports = { placeOrder, getOrders, getOrderById, updateOrderStatus, cancelOrder };
