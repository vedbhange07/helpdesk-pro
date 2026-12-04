const IORedis = require("ioredis");
const logger = require("../utils/logger");

const redisConnection = new IORedis({
    host: process.env.REDIS_HOST || "127.0.0.1",
    port: Number(process.env.REDIS_PORT) || 6379,
    maxRetriesPerRequest: null
});

redisConnection.on("connect", () => {
    logger.info("Redis connected successfully", {
        host: process.env.REDIS_HOST || "127.0.0.1",
        port: Number(process.env.REDIS_PORT) || 6379
    });
});

redisConnection.on("error", (error) => {
    logger.error("Redis connection error", {
        message: error.message
    });
});

redisConnection.on("close", () => {
    logger.warn("Redis connection closed");
});

redisConnection.on("reconnecting", () => {
    logger.warn("Redis reconnecting");
});

module.exports = redisConnection;