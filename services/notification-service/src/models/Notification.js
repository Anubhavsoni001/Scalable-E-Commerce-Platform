const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['email', 'sms', 'push', 'in_app'],
      required: true,
    },
    channel: {
      type: String,
      enum: ['order_confirmation', 'payment_confirmation', 'shipping_update', 'delivery_confirmation', 'order_cancelled', 'promotional', 'system'],
      required: true,
    },
    subject: {
      type: String,
      required: true,
    },
    body: {
      type: String,
      required: true,
    },
    recipient: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'sent', 'delivered', 'failed'],
      default: 'pending',
    },
    metadata: {
      orderId: String,
      orderNumber: String,
      paymentId: String,
    },
    sentAt: Date,
    failureReason: String,
    retryCount: {
      type: Number,
      default: 0,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ status: 1 });

module.exports = mongoose.model('Notification', notificationSchema);
