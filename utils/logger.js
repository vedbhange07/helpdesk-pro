const winston = require("winston");
const path = require("path");

const isProduction = process.env.NODE_ENV === "production";

const logger = winston.createLogger({
    level: isProduction ? "info" : "debug",

    format: winston.format.combine(
        winston.format.timestamp({
            format: "YYYY-MM-DD HH:mm:ss"
        }),

        winston.format.errors({ stack: true }),

        winston.format.json()
    ),

    transports: [
    new winston.transports.Console(),

    ...(process.env.NODE_ENV !== "test"
        ? [
            new winston.transports.File({
                filename: path.join("logs", "error.log"),
                level: "error"
            }),

            new winston.transports.File({
                filename: path.join("logs", "combined.log")
            })
        ]
        : [])
],
    exitOnError: false
});

module.exports = logger;