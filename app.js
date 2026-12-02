const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");

const authRoutes = require("./routes/authRoutes");
const roleRoutes = require("./routes/roleRoutes");
const ticketRoutes = require("./routes/ticketRoutes");
const messageRoutes = require("./routes/messageRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const queueRoutes = require("./routes/queueRoutes");

const app = express();

// Middleware
app.use(express.json());
app.use(cors());
app.use(helmet());
app.use(morgan("dev"));

// Swagger API Documentation
app.use(
    "/api-docs",
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec)
);

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/roles", roleRoutes);
app.use("/api/tickets", ticketRoutes);
app.use("/api/tickets", messageRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/admin/queues", queueRoutes);


/**
 * @swagger
 * /api/health:
 *   get:
 *     summary: Check API server health
 *     tags: [System]
 *     description: Checks whether the HelpDesk Pro API server is running.
 *     responses:
 *       200:
 *         description: API server is running successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: HelpDesk Pro API is running!
 */


// Health Check
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "HelpDesk Pro API is running!"
    });
});

module.exports = app;