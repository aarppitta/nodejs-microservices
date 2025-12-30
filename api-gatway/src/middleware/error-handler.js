import logger from '../utils/logger.js';

const errorHandler = (err, req, res, next) => {
    logger.error(error.stack);

    res.status(500).json({
        message: 'Internal Server Error',
        error: err.message,
    })
}

export default errorHandler;