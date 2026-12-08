const winston = require("winston");
const path = require("path");
const DailyRotateFile = require("winston-daily-rotate-file");

const isProduction = process.env.NODE_ENV === "production";
const isTest = process.env.NODE_ENV === "test";

const logDirectory = path.join(process.cwd(), "logs");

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

        ...(!isTest
            ? [
                new DailyRotateFile({
                    dirname: logDirectory,
                    filename: "error-%DATE%.log",
                    datePattern: "YYYY-MM-DD",
                    level: "error",
                    maxSize: "20m",
                    maxFiles: "14d"
                }),

                new DailyRotateFile({
                    dirname: logDirectory,
                    filename: "combined-%DATE%.log",
                    datePattern: "YYYY-MM-DD",
                    maxSize: "20m",
                    maxFiles: "14d"
                })
            ]
            : [])
    ],

    exitOnError: false
});

module.exports = logger;