const amqp = require('amqplib');

let connection = null;
let channel = null;

const RABBITMQ_URL = process.env.RABBITMQ_URL || 'amqp://guest:guest@rabbitmq:5672';

/**
 * Connect to RabbitMQ with retry logic
 */
const connect = async (retries = 5, delay = 5000) => {
  for (let i = 0; i < retries; i++) {
    try {
      connection = await amqp.connect(RABBITMQ_URL);
      channel = await connection.createChannel();
      console.log('✅ Connected to RabbitMQ');

      connection.on('error', (err) => {
        console.error('RabbitMQ connection error:', err.message);
      });

      connection.on('close', () => {
        console.log('RabbitMQ connection closed. Reconnecting...');
        setTimeout(() => connect(retries, delay), delay);
      });

      return channel;
    } catch (error) {
      console.log(`RabbitMQ connection attempt ${i + 1}/${retries} failed. Retrying in ${delay}ms...`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  throw new Error('Failed to connect to RabbitMQ after multiple retries');
};

/**
 * Publish a message to an exchange
 */
const publishMessage = async (exchange, routingKey, message) => {
  if (!channel) {
    throw new Error('RabbitMQ channel not initialized');
  }

  await channel.assertExchange(exchange, 'topic', { durable: true });
  channel.publish(
    exchange,
    routingKey,
    Buffer.from(JSON.stringify(message)),
    { persistent: true }
  );
  console.log(`📤 Published to ${exchange}/${routingKey}:`, message);
};

/**
 * Subscribe to messages from an exchange
 */
const subscribeMessage = async (exchange, queue, routingKey, handler) => {
  if (!channel) {
    throw new Error('RabbitMQ channel not initialized');
  }

  await channel.assertExchange(exchange, 'topic', { durable: true });
  const q = await channel.assertQueue(queue, { durable: true });
  await channel.bindQueue(q.queue, exchange, routingKey);

  channel.consume(q.queue, async (msg) => {
    if (msg) {
      try {
        const content = JSON.parse(msg.content.toString());
        console.log(`📥 Received from ${exchange}/${routingKey}:`, content);
        await handler(content);
        channel.ack(msg);
      } catch (error) {
        console.error('Error processing message:', error);
        channel.nack(msg, false, false);
      }
    }
  });

  console.log(`👂 Subscribed to ${exchange}/${routingKey} via queue ${queue}`);
};

/**
 * Close connection
 */
const close = async () => {
  if (channel) await channel.close();
  if (connection) await connection.close();
};

module.exports = { connect, publishMessage, subscribeMessage, close };
