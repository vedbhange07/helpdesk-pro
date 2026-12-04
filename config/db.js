const mongoose = require("mongoose");
const logger = require("../utils/logger");

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI);

        logger.info("MongoDB connected successfully", {
            host: conn.connection.host,
            database: conn.connection.name
        });

        return conn;

    } catch (error) {
        logger.error("MongoDB connection failed", {
            message: error.message,
            stack: error.stack
        });

        throw error;
    }
};

module.exports = connectDB;