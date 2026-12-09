const logger = require("../utils/logger");

const errorMiddleware = (err, req, res, next) => {
    // Log complete error details using Winston
    const isCorsError = err.message === "Not allowed by CORS";

    const statusCode = err.statusCode || (isCorsError ? 403 : 500);

    logger.error("API Error", {
        method: req.method,
        url: req.originalUrl,
        statusCode,
        message: err.message,
        stack: err.stack
    });

    res.status(statusCode).json({
        success: false,
        message: statusCode === 500
            ? "Internal Server Error"
            : isCorsError
                ? "Origin not allowed by CORS"
                : err.message
    });
};

module.exports = errorMiddleware;