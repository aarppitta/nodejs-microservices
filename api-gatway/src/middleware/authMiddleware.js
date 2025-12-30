import logger from "../utils/logger.js";
import jwt from "jsonwebtoken";

export const validateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    const maskToken = (t) => {
        if (!t) return '';
        if (typeof t !== 'string') t = String(t);
        if (t.length <= 16) return t.replace(/.(?=.{4})/g, '*');
        return `${t.slice(0,8)}...${t.slice(-8)}`;
    }

    if (!token) {
        logger.warn('No token provided');
        return res.status(401).json({ message: 'No token provided' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            // Log jwt error type and message to help debugging (expired, invalid signature, malformed)
            logger.warn('Invalid token', { name: err.name, message: err.message });

            // If the token is malformed, log a masked preview of the token/header and client info
            if (err.name === 'JsonWebTokenError' && err.message === 'jwt malformed') {
                try {
                    logger.warn('Malformed JWT received', {
                        tokenPreview: maskToken(token),
                        headerPreview: maskToken(authHeader),
                        ip: req.ip,
                        userAgent: req.headers['user-agent']
                    });
                } catch (e) {
                    logger.warn('Malformed JWT received (unable to preview token)');
                }
            }

            // 401 is more appropriate for invalid/unauthorized tokens
            return res.status(401).json({ message: 'Invalid token', error: err.name });
        }
        req.user = user;
        next();
    });
}