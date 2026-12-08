const IORedis = require("ioredis");
const redisOptions = require("./redisOptions");
const logger = require("../utils/logger");

const redisConnection = new IORedis(redisOptions);

redisConnection.on("connect", () => {
    logger.info("Redis connected successfully", {
        host: redisOptions.host,
        port: redisOptions.port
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