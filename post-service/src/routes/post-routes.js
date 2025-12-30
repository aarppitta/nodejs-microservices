import express from 'express';
import { createPost, getPostById, deletePost } from '../controller/post-controller.js';
import { authenticateRequest } from '../middleware/authMiddleware.js';

const router = express.Router();

// middleware -> this will tell if the user is authorized to enter or not
router.use(authenticateRequest);

router.post('/create-post', createPost);
// router.get('/all-post', getAllPost);
router.get('/:id', getPostById);
router.delete('/delete-post/:id', deletePost);

export default router;
