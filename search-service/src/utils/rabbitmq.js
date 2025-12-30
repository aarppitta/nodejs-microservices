import amqp from 'amqplib';
import logger from './logger.js';

let connection = null;
let channel = null;

export const connectToRabbitMQ = async () => {
  try {
    connection = await amqp.connect(process.env.RABBITMQ_URL);
    channel = await connection.createChannel();

    logger.info('Connected to RabbitMQ');
  } catch (error) {
    logger.error('Error connecting to RabbitMQ:', error);
    throw error; // IMPORTANT
  }
};

export const consumeEvent = async (queueName, handler) => {
  if (!channel) {
    throw new Error('RabbitMQ channel is not initialized');
  }

  await channel.assertQueue(queueName, { durable: true });

  channel.consume(queueName, async (msg) => {
    if (!msg) return;

    try {
      const data = JSON.parse(msg.content.toString());
      await handler(data);
      channel.ack(msg);
    } catch (error) {
      logger.error('Error processing message:', error);
      channel.nack(msg, false, false);
    }
  });
};
