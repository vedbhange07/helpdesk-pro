const { Queue } = require("bullmq");
const logger = require("../utils/logger");

const notificationQueue = new Queue("notificationQueue", {
    connection: {
        host: process.env.REDIS_HOST || "127.0.0.1",
        port: Number(process.env.REDIS_PORT) || 6379,
        maxRetriesPerRequest: null
    },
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