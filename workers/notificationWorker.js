const { Worker } = require("bullmq");

const Notification = require("../models/Notification");
const logger = require("../utils/logger");

const createNotificationWorker = (io) => {

    const worker = new Worker(
        "notificationQueue",

        async (job) => {
            logger.info("Processing notification job", {
            jobId: job.id,
            attemptsMade: job.attemptsMade
        });
                    const {
                recipient,
                sender,
                ticket,
                type,
                message
            } = job.data;

            // Save notification in MongoDB
            // Prevent duplicate notification records during retries
            let notification = await Notification.findOne({
            jobId: job.id
        });

        const isNewNotification = !notification;

        if (isNewNotification) {
            notification = await Notification.create({
                jobId: job.id,
                recipient,
                sender,
                ticket,
                type,
                message
            });
        }

            // Populate sender details
            await notification.populate("sender", "name email");

            // Send real-time notification
            // Send real-time notification only when newly created
            if (isNewNotification) {
                io.to(`user:${recipient}`).emit(
                    "new_notification",
                    notification
                );
            }
                        logger.info("Notification processed successfully", {
            jobId: job.id,
            notificationId: notification._id.toString()
        });

            return {
                success: true,
                notificationId: notification._id.toString()
            };
        },

        {
            connection: {
                host: process.env.REDIS_HOST || "127.0.0.1",
                port: Number(process.env.REDIS_PORT) || 6379,
                maxRetriesPerRequest: null
            },
            concurrency: 5
        }
    );

    worker.on("completed", (job) => {
    logger.info("Notification job completed", {
        jobId: job.id
    });
    });

    worker.on("failed", (job, error) => {
        logger.error("Notification job failed", {
            jobId: job?.id,
            attemptsMade: job?.attemptsMade,
            maxAttempts: job?.opts?.attempts,
            message: error.message,
            stack: error.stack
        });
    });

    worker.on("error", (error) => {
        logger.error("Notification worker error", {
            message: error.message,
            stack: error.stack
        });
    });

    logger.info("Notification worker started!");

    return worker;
};

module.exports = createNotificationWorker;