const { Queue } = require("bullmq");
const redisOptions = require("../config/redisOptions");
const logger = require("../utils/logger");

const notificationQueue = new Queue("notificationQueue", {
    connection: redisOptions,
    defaultJobOptions: {
        attempts: 5,
        backoff: {
            type: "exponential",
            delay: 2000
        },
        removeOnComplete: 1000,
        removeOnFail: 5000
    }
});

notificationQueue.on("error", (error) => {
    logger.error("Notification queue error", {
        message: error.message,
        stack: error.stack
    });
});

module.exports = notificationQueue;