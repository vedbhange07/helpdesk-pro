const dotenv = require("dotenv");
const http = require("http");
const { Server } = require("socket.io");

dotenv.config();

const connectDB = require("./config/db");
const app = require("./app");

const socketHandler = require("./sockets/socketHandler");
const createNotificationWorker = require("./workers/notificationWorker");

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

        // Start background notification worker
        const notificationWorker = createNotificationWorker(io);

        const PORT = process.env.PORT || 5000;

        server.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
            console.log("Socket.IO server is ready!");
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();