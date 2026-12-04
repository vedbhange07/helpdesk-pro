const logger = require("../utils/logger");

const errorMiddleware = (err, req, res, next) => {
    // Log complete error details using Winston
    logger.error("API Error", {
        method: req.method,
        url: req.originalUrl,
        statusCode: err.statusCode || 500,
        message: err.message,
        stack: err.stack
    });

    const statusCode = err.statusCode || 500;

    res.status(statusCode).json({
        success: false,
        message: statusCode === 500
            ? "Internal Server Error"
            : err.message
    });
};

module.exports = errorMiddleware;