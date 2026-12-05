const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const logger = require("./utils/logger");
const requestId = require("./middleware/requestId");
const mongoSanitize = require("express-mongo-sanitize");

const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");



const apiLimiter = require("./middleware/apiLimiter");
const errorMiddleware = require("./middleware/errorMiddleware");
const v1Routes = require("./routes/v1");
const monitoringService = require("./services/monitoringService");

const app = express();
// Request ID Middleware
app.use(requestId);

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

// HTTP Request Logging + API Monitoring
morgan.token("requestId", (req) => req.id);

app.use((req, res, next) => {
    const startTime = process.hrtime.bigint();

    res.on("finish", () => {
        const responseTime = Number(
            process.hrtime.bigint() - startTime
        ) / 1e6;
            // Ignore Swagger documentation requests
    if (req.originalUrl.startsWith("/api-docs")) {
        return;
    }

        // Capture Express route pattern
        const endpoint = req.route
            ? `${req.baseUrl}${req.route.path}`
            : req.originalUrl.split("?")[0];

        monitoringService.recordRequest(
            req.method,
            endpoint,
            res.statusCode,
            responseTime
        );
    });

    next();
});

app.use(
    morgan(":requestId :method :url :status :response-time ms", {
        stream: {
            write: (message) => logger.info(message.trim())
        }
    })
);
// General API Rate Limiting
app.use("/api", apiLimiter);
// API Version Metadata
app.use("/api/v1", (req, res, next) => {
    res.setHeader("X-API-Version", "v1");
    next();
});

app.use("/api", (req, res, next) => {
    // Do not modify V1 API responses
    if (
        req.originalUrl === "/api/v1" ||
        req.originalUrl.startsWith("/api/v1/")
    ) {
        return next();
    }

    // Legacy API version information
    res.setHeader("X-API-Version", "legacy");

    // Deprecation information
    res.setHeader("Deprecation", "true");
    res.setHeader("Sunset", "Sat, 31 Dec 2027 23:59:59 GMT");
    res.setHeader(
        "Link",
        '</api/v1>; rel="successor-version"'
    );

    next();
});
// Swagger API Documentation
app.use(
    "/api-docs",
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec)
);

//API Version 1 Routes
app.use("/api/v1", v1Routes);

// Legacy API Routes (Backward Compatibility)
app.use("/api", v1Routes);

/**
 * @swagger
 * /api/health:
 *   get:
 *     summary: Check system health
 *     tags: [System]
 *     description: Checks MongoDB, Redis, and notification worker availability.
 *     responses:
 *       200:
 *         description: All system services are healthy
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/HealthResponse'
 *       503:
 *         description: One or more system services are unhealthy
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/HealthResponse'
 */ 


// Centralized Error Handling Middleware
app.use(errorMiddleware);


module.exports = app;