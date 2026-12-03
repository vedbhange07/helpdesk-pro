
const rateLimit = require("express-rate-limit");

const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false,

    // Disable rate limiting during automated tests only
    skip: () => process.env.NODE_ENV === "test",

    message: {
        success: false,
        message: "Too many requests. Please try again after 15 minutes."
    }
});

module.exports = apiLimiter;
