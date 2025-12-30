import amqp from 'amqplib';
import logger from './logger.js';

let connection = null;
let channel = null;

const EXCHANGE_NAME = 'post_exchange';

export async function connectToRabbitMQ(){
    try{
        // 🔥 DO NOT redeclare with const
        connection = await amqp.connect(process.env.RABBITMQ_URL);
        channel = await connection.createChannel();

        await channel.assertExchange(EXCHANGE_NAME, 'topic', { durable: false });
        logger.info("Connected to RabbitMQ successfully");
    } catch(error){
        logger.error("RabbitMQ connection error:", error);
        throw error;
    }
}

export async function publishEvent(routingKey, message){
    if (!channel) {
        throw new Error('RabbitMQ channel is not initialized');
    }

    channel.publish(
        EXCHANGE_NAME,
        routingKey,
        Buffer.from(JSON.stringify(message))
    );

    logger.info(`Event published to RabbitMQ with routing key: ${routingKey}`);
}
