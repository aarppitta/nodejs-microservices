import dotenv from 'dotenv';
dotenv.config();
import mongoose from 'mongoose';
import logger from './utils/logger.js';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import {RateLimiterRedis} from 'rate-limiter-flexible'; 
import Redis from 'ioredis';
import Redisstore from 'rate-limit-redis';
import router from './routes/user-service.js';
import errorHandler from './middleware/error-handler.js';

const app = express();
const PORT = process.env.PORT || 3001;

//connect mongodb
mongoose.connect(process.env.MONGO_URI)
.then(() => { logger.info('Connected to MongoDB');})
.catch((err)=>{logger.error('Failed to connect to MongoDB', err)});

//redis client
const redisClient = new Redis(process.env.REDIS_URL);

//middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
    logger.info(`Received ${req.method} request for ${req.url}`);
    logger.info(`Received body ${req.body}`);
    next();
});


//DDos protection and rate limiting
const rateLimiter = new RateLimiterRedis({
    storeClient: redisClient,
    keyPrefix: 'middleware',
    points: 10, // Number of points
    duration: 6, // Per second(s)
});

app.use((req, res, next) => {
    rateLimiter.consume(req.ip).then(() => {
        next();
    }).catch(() => {
        logger.warn(`Rate limit exceeded for IP: ${req.ip}`);
        res.status(429).json({
            success: false,
            message: 'Too Many Requests'
        })
    })
});

// IP based rate limiting for sensitive endpoints like register
const sensitiveRateLimiter = new RateLimiterRedis({
    storeClient: redisClient,
    keyPrefix: 'sensitive',
    points: 50,           // limit of 50
    duration: 15 * 60,    // per 15 minutes
});

const sensitiveRateLimiterMiddleware = async (req, res, next) => {
    try {
        await sensitiveRateLimiter.consume(req.ip);
        next();
    } catch {
        logger.warn(`Sensitive endpoint rate limit exceeded for IP: ${req.ip}`);
        res.status(429).json({
            success: false,
            message: 'Too Many Requests on sensitive endpoint'
        });
    }
};

// apply to sensitive routes
app.use('/api/auth/register', sensitiveRateLimiterMiddleware);


//Routes
app.use('/api/auth', router);

//error handler
app.use(errorHandler);

app.listen(PORT, () =>{
    logger.info(`User Service running on port ${PORT}`);
});


//unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
});