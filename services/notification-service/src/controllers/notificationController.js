const Notification = require('../models/Notification');
const { ApiError, asyncHandler } = require('../../../shared/middleware/errorHandler');

/**
 * Email templates for different notification channels
 */
const emailTemplates = {
  order_confirmation: (data) => ({
    subject: `Order Confirmed - ${data.orderNumber}`,
    body: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0;">Order Confirmed! ✅</h1>
        </div>
        <div style="padding: 30px; background: #f8f9fa;">
          <h2>Thank you for your order!</h2>
          <p>Your order <strong>${data.orderNumber}</strong> has been confirmed.</p>
          <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Order Total:</strong> $${data.total}</p>
            <p><strong>Items:</strong> ${data.items?.length || 0}</p>
            <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
          </div>
          <p>We'll send you another email when your order ships.</p>
        </div>
        <div style="padding: 20px; text-align: center; color: #666; font-size: 12px;">
          <p>© ${new Date().getFullYear()} E-Commerce Platform. All rights reserved.</p>
        </div>
      </div>
    `,
  }),

  payment_confirmation: (data) => ({
    subject: `Payment Received - $${data.amount}`,
    body: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0;">Payment Received! 💳</h1>
        </div>
        <div style="padding: 30px; background: #f8f9fa;">
          <p>Your payment of <strong>$${data.amount}</strong> has been processed successfully.</p>
          <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Transaction ID:</strong> ${data.transactionId}</p>
            <p><strong>Order ID:</strong> ${data.orderId}</p>
            <p><strong>Status:</strong> Completed</p>
          </div>
        </div>
      </div>
    `,
  }),

  shipping_update: (data) => ({
    subject: `Your Order Has Shipped - ${data.orderNumber}`,
    body: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0;">Your Order Has Shipped! 📦</h1>
        </div>
        <div style="padding: 30px; background: #f8f9fa;">
          <p>Great news! Your order <strong>${data.orderNumber}</strong> is on its way.</p>
          <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Tracking Number:</strong> ${data.trackingNumber || 'N/A'}</p>
            <p><strong>Status:</strong> Shipped</p>
          </div>
        </div>
      </div>
    `,
  }),

  order_cancelled: (data) => ({
    subject: `Order Cancelled - ${data.orderNumber}`,
    body: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #f5af19 0%, #f12711 100%); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0;">Order Cancelled ❌</h1>
        </div>
        <div style="padding: 30px; background: #f8f9fa;">
          <p>Your order <strong>${data.orderNumber}</strong> has been cancelled.</p>
          <p>If you were charged, a refund will be processed within 5-10 business days.</p>
        </div>
      </div>
    `,
  }),
};

/**
 * Mock email sender (in production, use SendGrid/SES)
 */
const sendEmail = async (to, subject, body) => {
  console.log(`📧 [MOCK EMAIL] To: ${to} | Subject: ${subject}`);
  // Simulate sending delay
  await new Promise((resolve) => setTimeout(resolve, 200));
  return { success: true, messageId: `msg_${Date.now()}` };
};

/**
 * Mock SMS sender (in production, use Twilio)
 */
const sendSMS = async (to, body) => {
  console.log(`📱 [MOCK SMS] To: ${to} | Body: ${body.substring(0, 100)}...`);
  await new Promise((resolve) => setTimeout(resolve, 100));
  return { success: true, sid: `sms_${Date.now()}` };
};

/**
 * Send a notification
 */
const sendNotification = asyncHandler(async (req, res) => {
  const { userId, type, channel, recipient, metadata } = req.body;

  if (!userId || !type || !channel || !recipient) {
    throw new ApiError(400, 'userId, type, channel, and recipient are required');
  }

  const template = emailTemplates[channel];
  const content = template ? template(metadata || {}) : { subject: channel, body: `Notification: ${channel}` };

  const notification = await Notification.create({
    userId,
    type,
    channel,
    subject: content.subject,
    body: content.body,
    recipient,
    metadata,
    status: 'pending',
  });

  // Send based on type
  try {
    if (type === 'email') {
      await sendEmail(recipient, content.subject, content.body);
    } else if (type === 'sms') {
      const plainText = content.body.replace(/<[^>]*>/g, '').trim().substring(0, 160);
      await sendSMS(recipient, plainText);
    }

    notification.status = 'sent';
    notification.sentAt = new Date();
  } catch (error) {
    notification.status = 'failed';
    notification.failureReason = error.message;
  }

  await notification.save();

  res.status(201).json({
    success: true,
    message: `Notification ${notification.status}`,
    data: { notification },
  });
});

/**
 * Get user's notifications
 */
const getNotifications = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { page = 1, limit = 20, channel } = req.query;

  const filter = { userId };
  if (channel) filter.channel = channel;

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [notifications, total, unread] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
    Notification.countDocuments(filter),
    Notification.countDocuments({ userId, isRead: false }),
  ]);

  res.json({
    success: true,
    data: {
      notifications,
      unread,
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
 * Mark notification as read
 */
const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id },
    { isRead: true },
    { new: true }
  );

  if (!notification) {
    throw new ApiError(404, 'Notification not found');
  }

  res.json({ success: true, data: { notification } });
});

/**
 * Handle RabbitMQ events
 */
const handleOrderCreated = async (data) => {
  console.log('📩 Processing order.created notification:', data.orderNumber);
  const template = emailTemplates.order_confirmation(data);

  await Notification.create({
    userId: data.userId,
    type: 'email',
    channel: 'order_confirmation',
    subject: template.subject,
    body: template.body,
    recipient: data.userId, // In production, look up user's email
    metadata: { orderId: data.orderId, orderNumber: data.orderNumber },
    status: 'sent',
    sentAt: new Date(),
  });
};

const handlePaymentProcessed = async (data) => {
  console.log('📩 Processing payment.processed notification:', data.orderId);
  if (data.status === 'completed') {
    const template = emailTemplates.payment_confirmation(data);

    await Notification.create({
      userId: data.userId,
      type: 'email',
      channel: 'payment_confirmation',
      subject: template.subject,
      body: template.body,
      recipient: data.userId,
      metadata: { orderId: data.orderId, paymentId: data.paymentId },
      status: 'sent',
      sentAt: new Date(),
    });
  }
};

const handleOrderStatusUpdated = async (data) => {
  console.log('📩 Processing order status update notification:', data.status);
  const channelMap = {
    shipped: 'shipping_update',
    cancelled: 'order_cancelled',
  };

  const channel = channelMap[data.status];
  if (channel) {
    const template = emailTemplates[channel](data);

    await Notification.create({
      userId: data.userId,
      type: 'email',
      channel,
      subject: template.subject,
      body: template.body,
      recipient: data.userId,
      metadata: { orderId: data.orderId, orderNumber: data.orderNumber },
      status: 'sent',
      sentAt: new Date(),
    });
  }
};

module.exports = {
  sendNotification,
  getNotifications,
  markAsRead,
  handleOrderCreated,
  handlePaymentProcessed,
  handleOrderStatusUpdated,
};
