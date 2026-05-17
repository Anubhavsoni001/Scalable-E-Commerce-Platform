const Redis = require('ioredis');
const axios = require('axios');
const { ApiError, asyncHandler } = require('../../../shared/middleware/errorHandler');

const redis = new Redis({
  host: process.env.REDIS_HOST || 'redis',
  port: process.env.REDIS_PORT || 6379,
  retryDelayOnFailover: 2000,
  maxRetriesPerRequest: 3,
});

const CART_TTL = 60 * 60 * 24 * 7; // 7 days
const PRODUCT_SERVICE_URL = process.env.PRODUCT_SERVICE_URL || 'http://product-service:3002';

// get cart key for redis
const cartKey = (userId) => `cart:${userId}`;

// fetch user cart
const getCart = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const cartData = await redis.get(cartKey(userId));

  const cart = cartData ? JSON.parse(cartData) : { items: [], total: 0, itemCount: 0 };

  res.json({
    success: true,
    data: { cart },
  });
});

// add new item to cart
// TODO: need to add logic to merge identical items better
const addItem = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { productId, quantity = 1 } = req.body;

  if (!productId) {
    throw new ApiError(400, 'Product ID is required');
  }

  // Verify product exists and get details
  let product;
  try {
    const response = await axios.get(`${PRODUCT_SERVICE_URL}/api/products/${productId}`);
    product = response.data.data.product;
  } catch (error) {
    throw new ApiError(404, 'Product not found');
  }

  // Check inventory
  if (product.inventory.quantity - product.inventory.reserved < quantity) {
    throw new ApiError(400, 'Insufficient inventory');
  }

  // Get existing cart
  const cartData = await redis.get(cartKey(userId));
  const cart = cartData ? JSON.parse(cartData) : { items: [] };

  // Check if item already in cart
  const existingIndex = cart.items.findIndex((item) => item.productId === productId);

  if (existingIndex >= 0) {
    cart.items[existingIndex].quantity += quantity;
    cart.items[existingIndex].subtotal = cart.items[existingIndex].quantity * cart.items[existingIndex].price;
  } else {
    cart.items.push({
      productId,
      name: product.name,
      price: product.price,
      image: product.images?.[0]?.url || '',
      quantity,
      subtotal: product.price * quantity,
    });
  }

  // Recalculate totals
  cart.total = cart.items.reduce((sum, item) => sum + item.subtotal, 0);
  cart.itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  cart.updatedAt = new Date().toISOString();

  await redis.setex(cartKey(userId), CART_TTL, JSON.stringify(cart));

  res.json({
    success: true,
    message: 'Item added to cart',
    data: { cart },
  });
});

// update item qty
const updateItem = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { productId } = req.params;
  const { quantity } = req.body;

  if (quantity < 0) {
    throw new ApiError(400, 'Quantity must be non-negative');
  }

  const cartData = await redis.get(cartKey(userId));
  if (!cartData) {
    throw new ApiError(404, 'Cart is empty');
  }

  const cart = JSON.parse(cartData);
  const itemIndex = cart.items.findIndex((item) => item.productId === productId);

  if (itemIndex < 0) {
    throw new ApiError(404, 'Item not found in cart');
  }

  if (quantity === 0) {
    cart.items.splice(itemIndex, 1);
  } else {
    cart.items[itemIndex].quantity = quantity;
    cart.items[itemIndex].subtotal = cart.items[itemIndex].price * quantity;
  }

  cart.total = cart.items.reduce((sum, item) => sum + item.subtotal, 0);
  cart.itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  cart.updatedAt = new Date().toISOString();

  await redis.setex(cartKey(userId), CART_TTL, JSON.stringify(cart));

  res.json({
    success: true,
    message: 'Cart updated',
    data: { cart },
  });
});

// remove item
const removeItem = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { productId } = req.params;

  const cartData = await redis.get(cartKey(userId));
  if (!cartData) {
    throw new ApiError(404, 'Cart is empty');
  }

  const cart = JSON.parse(cartData);
  cart.items = cart.items.filter((item) => item.productId !== productId);

  cart.total = cart.items.reduce((sum, item) => sum + item.subtotal, 0);
  cart.itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  cart.updatedAt = new Date().toISOString();

  await redis.setex(cartKey(userId), CART_TTL, JSON.stringify(cart));

  res.json({
    success: true,
    message: 'Item removed from cart',
    data: { cart },
  });
});

// wipe cart
const clearCart = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  await redis.del(cartKey(userId));

  res.json({
    success: true,
    message: 'Cart cleared',
    data: { cart: { items: [], total: 0, itemCount: 0 } },
  });
});

module.exports = { getCart, addItem, updateItem, removeItem, clearCart, redis };
