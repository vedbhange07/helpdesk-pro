const dotenv = require("dotenv");
const http = require("http");
const { Server } = require("socket.io");

dotenv.config();

const connectDB = require("./config/db");
const app = require("./app");

const socketHandler = require("./sockets/socketHandler");
const createNotificationWorker = require("./workers/notificationWorker");
const logger = require("./utils/logger");   

// Create HTTP server
const server = http.createServer(app);

// Create Socket.IO server
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Make io accessible inside controllers
app.set("io", io);

// Initialize Socket.IO events
socketHandler(io);

// Start server
const startServer = async () => {
    try {
        await connectDB();
        logger.info("MongoDB connected successfully");

        // Start background notification worker
        const notificationWorker = createNotificationWorker(io);
        logger.info("Notification worker initialized");

        const PORT = process.env.PORT || 5000;

        server.listen(PORT, () => {
            logger.info(`Server running on port ${PORT}`);
            logger.info("Socket.IO server is ready!");
        });

    } catch (error) {
        logger.error("Server startup failed", {
            message: error.message,
            stack: error.stack
        });

        process.exit(1);
    }
};

startServer();