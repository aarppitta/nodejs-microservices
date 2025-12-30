import dotenv from 'dotenv';
dotenv.config(); // MUST come first
import { uploadMediaToCloudinary } from "./utils/cloudinary.js"; 

import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';

import mediaRoutes from './routes/media-routes.js';
import logger from './utils/logger.js';
import errorHandler from './middleware/error-handler.js';
import { consumeEvent } from './utils/rabbitmq.js';
import { connectToRabbitMQ } from './utils/rabbitmq.js';
import { handlePostDeleted } from './eventHandlers/media-event-handler.js';

const app = express();
const PORT = process.env.PORT || 3003;

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => logger.info('Connected to MongoDB'))
  .catch(err => logger.error('MongoDB connection error:', err));

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  logger.info(`Received ${req.method} request for ${req.url}`);
  next();
});

// Media routes
app.use('/api/media', mediaRoutes);

// Global error handler
app.use(errorHandler);

async function startServer(){
    try{
        await connectToRabbitMQ();
        //consume all events
        await consumeEvent('post.deleted', handlePostDeleted);
        // Start server
        app.listen(PORT, () => {
        logger.info(`Media Service running on port ${PORT}`);
        });

    }catch(error){
        logger.error("Error starting server:", error);
        process.exit(1);
    }
}
startServer();
