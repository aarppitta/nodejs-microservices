import express from 'express';
import mongoose from 'mongoose';
import { authenticateRequest } from '../middleware/authMiddleware.js'; 
import { searchPost } from '../controller/search-controller.js';

const router = express.Router();

router.use(authenticateRequest);


// Search posts route
router.get('/posts', searchPost);

export default router;

