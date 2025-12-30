import logger from '../utils/logger.js';

export const authenticateRequest = (req, res, next) => {
    const userId = req.headers['x-user-id']; // we ll get from api-gateway

    if(!userId) {
        logger.warn('Authentication failed: No user ID provided in headers');
        return res.status(401).json({ error: 'Unauthorized: No user ID provided' });
    }
    
    req.userId = userId;
    next();
}
