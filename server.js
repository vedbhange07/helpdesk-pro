const dotenv = require("dotenv");
dotenv.config();

require("./config/env");
const http = require("http");
const { Server } = require("socket.io");
const mongoose = require("mongoose");
const redisConnection = require("./config/redis");

const connectDB = require("./config/db");
const app = require("./app");

const socketHandler = require("./sockets/socketHandler");
const createNotificationWorker = require("./workers/notificationWorker");
const logger = require("./utils/logger");   
const notificationQueue = require("./queues/notificationQueue");

let notificationWorker;
let isShuttingDown = false;

// Create HTTP server
const server = http.createServer(app);

// Configure allowed frontend origins
const allowedOrigins = process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(",").map(origin => origin.trim())
    : [];

// Create Socket.IO server with restricted CORS
const io = new Server(server, {
    cors: {
        origin: (origin, callback) => {
            // Allow requests without an Origin header
            if (!origin) {
                return callback(null, true);
            }

            if (allowedOrigins.includes(origin)) {
                return callback(null, true);
            }

            return callback(new Error("Not allowed by CORS"));
        },
        methods: ["GET", "POST"],
        credentials: true
    }
});

// Make io accessible inside controllers
app.set("io", io);

// Initialize Socket.IO events
socketHandler(io);

const shutdown = async (signal) => {
    if (isShuttingDown) return;

    isShuttingDown = true;

    logger.info(`${signal} received. Starting graceful shutdown...`);

    try {
        // 1. Close Socket.IO and the HTTP server
        await new Promise((resolve) => {
            io.close(() => {
                logger.info("HTTP and Socket.IO servers closed");
                resolve();
            });
        });

        // 2. Close notification worker
        if (notificationWorker) {
            await notificationWorker.close();
            logger.info("Notification worker closed");
        }

        // 3. Close BullMQ notification queue
        await notificationQueue.close();
        logger.info("Notification queue closed");

        // 4. Close MongoDB
        await mongoose.disconnect();
        logger.info("MongoDB disconnected");

        // 5. Close application Redis connection
        if (redisConnection.status === "ready") {
            await redisConnection.quit();
        } else {
            redisConnection.disconnect();
        }

        logger.info("Redis connection closed");
        logger.info("Graceful shutdown completed");

        process.exitCode = 0;

    } catch (error) {
        logger.error("Error during graceful shutdown", {
            message: error.message,
            stack: error.stack
        });

        process.exitCode = 1;
    }
};

// Start server
const startServer = async () => {
    try {
        await connectDB();
        logger.info("MongoDB connected successfully");

        // Start background notification worker
        notificationWorker = createNotificationWorker(io);
        logger.info("Notification worker initialized");

        // Make notification worker accessible to health checks
        app.set("notificationWorker", notificationWorker);


        const PORT = process.env.PORT || 5000;

        await new Promise((resolve, reject) => {
            server.once("error", reject);

            server.listen(PORT, () => {
                server.removeListener("error", reject);

                logger.info(`Server running on port ${PORT}`);
                logger.info("Socket.IO server is ready!");

                resolve();
            });
        });
    } catch (error) {
        logger.error("Server startup failed", {
            message: error.message,
            stack: error.stack
        });

        await shutdown("STARTUP_FAILURE");

        process.exitCode = 1;
    }
}

// Handle graceful shutdown signals
process.once("SIGINT", () => shutdown("SIGINT"));
process.once("SIGTERM", () => shutdown("SIGTERM"));

startServer();