const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const logger = require("./utils/logger");
const mongoSanitize = require("express-mongo-sanitize");

const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");

const authRoutes = require("./routes/authRoutes");
const roleRoutes = require("./routes/roleRoutes");
const ticketRoutes = require("./routes/ticketRoutes");
const messageRoutes = require("./routes/messageRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const queueRoutes = require("./routes/queueRoutes");
const apiLimiter = require("./middleware/apiLimiter");
const errorMiddleware = require("./middleware/errorMiddleware");
const healthRoutes = require("./routes/healthRoutes");

const app = express();

// Security Middleware
app.use(helmet());

const allowedOrigins = process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(",").map(origin => origin.trim())
    : [];

app.use(cors({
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

    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],

    allowedHeaders: [
        "Content-Type",
        "Authorization"
    ],

    credentials: true
}));

app.use(express.json({
    limit: "10kb"
}));
// MongoDB NoSQL Injection Protection
app.use((req, res, next) => {
    if (req.body && typeof req.body === "object") {
        mongoSanitize.sanitize(req.body);
    }

    if (req.query && typeof req.query === "object") {
        const sanitizedQuery = mongoSanitize.sanitize(req.query);

        Object.defineProperty(req, "query", {
            value: sanitizedQuery,
            writable: true,
            configurable: true,
            enumerable: true
        });
    }

    next();
});

// HTTP Request Logging using Morgan + Winston
app.use(
    morgan("dev", {
        stream: {
            write: (message) => logger.info(message.trim())
        }
    })
);
// General API Rate Limiting
app.use("/api", apiLimiter);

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
app.use("/api/health", healthRoutes);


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



// Centralized Error Handling Middleware
app.use(errorMiddleware);


module.exports = app;