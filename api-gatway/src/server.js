import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import cors from 'cors';
import Redis from 'ioredis';
import helmet from 'helmet';
import { RateLimiterRedis } from 'rate-limiter-flexible';
import logger from './utils/logger.js';
import proxy from 'express-http-proxy';
import errorHandler from './middleware/error-handler.js';
import { validateToken } from './middleware/authMiddleware.js';

const app = express();
const PORT = process.env.PORT || 3000;
const redisClient = new Redis(process.env.REDIS_URL);


//middlewares
app.use(helmet());
app.use(cors());
app.use(errorHandler);


//rate limiting
const redisLimiter = new RateLimiterRedis({
    storeClient: redisClient,
    keyPrefix: 'sensitive',
    points: 50,        // limit of 50
    duration: 15 * 60, // per 15 minutes
});

const limiterMiddleware = async (req, res, next) => {
    try {
        await redisLimiter.consume(req.ip);
        next();
    } catch (err) {
        res.status(429).json({ message: 'Too many requests' });
    }
};

app.use(limiterMiddleware);

app.use((req, res, next) => {
    logger.info(`Received ${req.method} request for ${req.url}`);
    // Log body safely as JSON so objects aren't shown as [object Object]
    try {
        logger.info(`Request body: ${JSON.stringify(req.body)}`);
    } catch (e) {
        logger.info('Request body: <unstringifiable>');
    }
    next();
});

//create proxy routes to replace the path
// api-gatway => v1/auth/register => 3000
// user-service => api/auth/register => 3001    

// localhost://3000/v1/auth/register -> http://localhost:3001/api/auth/register
// so basically replacing v1 with api from two different folders

const proxyOptions = {
    proxyReqPathResolver: (req) => {
        return req.originalUrl.replace(/^\/v1/, '/api');
    },
    proxyErrorHandler: (err, res, next) => {
        logger.error(`Proxy error: ${err.message}`);
        res.status(500).send('Proxy error');
        next();
    }
}

//setting up proxy for user-servce

app.use('/v1/auth', proxy(process.env.USER_SERVICE_URL,{
    // requested to other service
    ...proxyOptions,
    proxyReqOptDecorator: (proxyReqOpts, srcReq)=>{
        proxyReqOpts.headers["Content-Type"] = "application/json"
        // Ensure Authorization header is forwarded when present
        if (srcReq.headers && srcReq.headers.authorization) {
            proxyReqOpts.headers.authorization = srcReq.headers.authorization;
        }
        return proxyReqOpts;
    },
    //getting response from other service
    userResDecorator:(proxyRes, proxyResData, userReq, userRes) =>{
        logger.info(`Response from user service: ${proxyRes.statusCode}`);
        return proxyResData;
    }
    }
));

// setting up proxy for post-service (keep it minimal: forward identity headers and log responses)
app.use('/v1/posts', validateToken, proxy(process.env.POST_SERVICE_URL, {
    ...proxyOptions,
    proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
        proxyReqOpts.headers = proxyReqOpts.headers || {};
        proxyReqOpts.headers['Content-Type'] = 'application/json';

        // forward user id from validated token (id || userId || _id)
        const userIdFromToken = srcReq.user?.userId ?? srcReq.user?.id ?? srcReq.user?._id;
        if (userIdFromToken) proxyReqOpts.headers['x-user-id'] = userIdFromToken;

        // forward Authorization header when present
        if (srcReq.headers?.authorization) proxyReqOpts.headers.authorization = srcReq.headers.authorization;

        return proxyReqOpts;
    },
    userResDecorator: (proxyRes, proxyResData) => {
        logger.info(`Response from post service: ${proxyRes.statusCode}`);
        return proxyResData;
    }
}));

// setting up proxy for media-service
app.use('/v1/media', validateToken, proxy(process.env.MEDIA_SERVICE_URL,{
    ...proxyOptions,
    parseReqBody: false,
    proxyReqOptDecorator:(proxyReqOpts, srcReq) => {
        // forward x-user-id only when available to avoid setting undefined header values
        const userId = srcReq.user?.userId ?? srcReq.user?.id ?? srcReq.user?._id;
        if (userId) {
            proxyReqOpts.headers = { ...(proxyReqOpts.headers || {}), ['x-user-id']: userId };
        }

        // Diagnostic log: record incoming Content-Type and resolved userId for media uploads
        try {
            logger.info('Proxying media request', { incomingContentType: srcReq.headers?.['content-type'], userId });
        } catch (e) {
            // ignore logging failures
        }

        // Preserve incoming Content-Type for multipart requests (do not overwrite)
        return proxyReqOpts;
    },
    userResDecorator:(proxyRes, proxyResData)=>{
        logger.info(`Response from media service: ${proxyRes.statusCode}`);
        return proxyResData;
    }, 
    
}));

// setting up proxy for search-service
app.use('/v1/search', validateToken, proxy(process.env.SEARCH_SERVICE_URL, {
    ...proxyOptions,
    proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
        proxyReqOpts.headers = proxyReqOpts.headers || {};
        proxyReqOpts.headers['Content-Type'] = 'application/json';

        // forward user id from validated token (id || userId || _id)
        const userIdFromToken = srcReq.user?.userId ?? srcReq.user?.id ?? srcReq.user?._id;
        if (userIdFromToken) proxyReqOpts.headers['x-user-id'] = userIdFromToken;

        // forward Authorization header when present
        if (srcReq.headers?.authorization) proxyReqOpts.headers.authorization = srcReq.headers.authorization;

        return proxyReqOpts;
    },
    userResDecorator: (proxyRes, proxyResData) => {
        logger.info(`Response from search service: ${proxyRes.statusCode}`);
        return proxyResData;
    }
}));

app.use(express.json());


app.listen(PORT, () => {
    logger.info(`API Gateway running on port ${PORT}`);
    logger.info(`User Service running on port ${process.env.USER_SERVICE_URL}`);
    logger.info(`Post Service running on port ${process.env.POST_SERVICE_URL}`);
    logger.info(`Media Service running on port ${process.env.MEDIA_SERVICE_URL}`);
    logger.info(`Search Service running on port ${process.env.SEARCH_SERVICE_URL}`);
    logger.info(`Redis running on port ${process.env.REDIS_URL}`);
});