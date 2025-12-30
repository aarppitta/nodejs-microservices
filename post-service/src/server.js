import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import mongoose from 'mongoose';
import Redis from 'ioredis';
import cors from 'cors';
import helmet from 'helmet';
import postRoutes from './routes/post-routes.js';
import errorHandler from './middleware/error-handler.js';
import logger from './utils/logger.js';
import { connectToRabbitMQ } from './utils/rabbitmq.js';

const app = express();
const PORT = process.env.PORT || 3002;

mongoose.connect(process.env.MONGO_URI)
.then(()=>{
    logger.info('Connected to MongoDB');
}).catch((err)=>{
    logger.error('MongoDB connection error:', err);
});


const redisClient = new Redis(process.env.REDIS_URL)


//middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
    logger.info(`Received request ${req.method} to ${req.url}`);
    // log a compact representation of headers (avoid dumping body here)
    try {
        logger.info(`Request headers: ${JSON.stringify(req.headers)}`);
    } catch (e) {
        logger.info('Request headers: <unable to stringify headers>');
    }
    next();
});

// routes = pass redis client to routes
app.use('/api/posts', (req, res, next) => {
    req.redisClient = redisClient;
    next();
}, postRoutes);

// error handling middleware
app.use(errorHandler);

async function startServer(){
    try{
        await connectToRabbitMQ();
        app.listen(PORT, () => {
        logger.info(`Post service running on port ${PORT}`);
});
    }catch(error){
        logger.error("Error starting server:", error);
        process.exit(1);
    }
}
startServer();

//unhandled promise rejection
process.on('unhandledRejection', (err) => {
    logger.error('Unhandled Promise Rejection:', err);
});