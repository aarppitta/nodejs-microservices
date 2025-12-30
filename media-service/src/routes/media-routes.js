import express from 'express';
import multer from 'multer';
import { mediaUpload, getAllMedia } from '../controller/media-controller.js';
import { authenticateRequest } from '../middleware/authMiddleware.js';
import logger from '../utils/logger.js';

const router = express.Router();

// Multer setup
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
}).single('File');

// Media upload route
router.post(
  '/upload',
  authenticateRequest,
  (req, res, next) => {
    logger.info('Media upload headers', { headers: req.headers });

    const contentType = req.headers['content-type'] || '';
    if (!contentType.includes('multipart/form-data') || !contentType.includes('boundary=')) {
      logger.warn('Invalid Content-Type', { contentType });
      return res.status(400).json({
        error: 'Invalid Content-Type. Use form-data upload with a boundary.',
      });
    }

    upload(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        logger.error('Multer error:', err);
        return res.status(400).json({ error: err.message });
      } else if (err) {
        logger.error('Unknown upload error:', err);
        return res.status(500).json({ error: 'Unknown error during file upload' });
      }
      if (!req.file) {
        logger.warn('No file provided');
        return res.status(400).json({ error: 'No file provided' });
      }
      next();
    });
  },
  mediaUpload
);

// Get all media route
router.get('/get', authenticateRequest, getAllMedia);

export default router;
