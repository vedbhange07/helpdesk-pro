const { getSystemHealth } = require("../services/healthService");
const logger = require("../utils/logger");

const getHealthStatus = async (req, res, next) => {
    try {
        const worker = req.app.get("notificationWorker");

        const health = await getSystemHealth(worker);

        const statusCode = health.status === "healthy" ? 200 : 503;

        res.status(statusCode).json({
            success: health.status === "healthy",
            message: "System health check completed",
            data: health
        });

    } catch (error) {
        logger.error("Health check failed", {
            message: error.message,
            stack: error.stack
        });

        next(error);
    }
};

module.exports = {
    getHealthStatus
};