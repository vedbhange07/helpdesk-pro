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

const getSystemHealth = async () => {
    const mongoDB = checkMongoDB();
    const redis = await checkRedis();

    const isHealthy =
        mongoDB.status === "connected" &&
        redis.status === "connected";

    return {
        status: isHealthy ? "healthy" : "unhealthy",
        timestamp: new Date().toISOString(),
        services: {
            mongodb: mongoDB,
            redis: redis
        }
    };
};

module.exports = {
    getSystemHealth
};