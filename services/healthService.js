const mongoose = require("mongoose");
const redisConnection = require("../config/redis");

const checkMongoDB = () => {
    return {
        status: mongoose.connection.readyState === 1
            ? "connected"
            : "disconnected"
    };
};

const checkRedis = async () => {
    try {
        const response = await redisConnection.ping();

        return {
            status: response === "PONG" ? "connected" : "unhealthy"
        };

    } catch (error) {
        return {
            status: "disconnected",
            message: error.message
        };
    }
};

const checkNotificationWorker = (worker) => {
    if (!worker) {
        return {
            status: "not_initialized"
        };
    }

    return {
        status: worker.isRunning() ? "running" : "stopped"
    };
};

const getSystemHealth = async (worker) => {
    const mongoDB = checkMongoDB();
    const redis = await checkRedis();
    const notificationWorker = checkNotificationWorker(worker);

    const isHealthy =
        mongoDB.status === "connected" &&
        redis.status === "connected" &&
        notificationWorker.status === "running";

    return {
        status: isHealthy ? "healthy" : "unhealthy",
        timestamp: new Date().toISOString(),

        services: {
            mongodb: mongoDB,
            redis: redis,
            notificationWorker: notificationWorker
        }
    };
};

module.exports = {
    getSystemHealth
};