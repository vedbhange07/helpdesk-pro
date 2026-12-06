jest.mock("mongoose", () => ({
    connection: {
        readyState: 1
    }
}));

jest.mock("../config/redis", () => ({
    ping: jest.fn()
}));

const mongoose = require("mongoose");
const redisConnection = require("../config/redis");

const { getSystemHealth } = require("../services/healthService");

describe("Health Service Tests", () => {

    beforeEach(() => {
        jest.clearAllMocks();

        mongoose.connection.readyState = 1;

        redisConnection.ping.mockResolvedValue("PONG");
    });

    // 1. All services healthy
    test("should return healthy when all services are running", async () => {
        const worker = {
            isRunning: jest.fn().mockReturnValue(true)
        };

        const result = await getSystemHealth(worker);

        expect(result.status).toBe("healthy");
        expect(result.services.mongodb.status).toBe("connected");
        expect(result.services.redis.status).toBe("connected");
        expect(result.services.notificationWorker.status).toBe("running");
        expect(result.timestamp).toBeDefined();
    });

    // 2. MongoDB disconnected
    test("should return unhealthy when MongoDB is disconnected", async () => {
        mongoose.connection.readyState = 0;

        const worker = {
            isRunning: jest.fn().mockReturnValue(true)
        };

        const result = await getSystemHealth(worker);

        expect(result.status).toBe("unhealthy");
        expect(result.services.mongodb.status).toBe("disconnected");
    });

    // 3. Redis returns an unexpected response
    test("should return unhealthy when Redis response is not PONG", async () => {
        redisConnection.ping.mockResolvedValue("ERROR");

        const worker = {
            isRunning: jest.fn().mockReturnValue(true)
        };

        const result = await getSystemHealth(worker);

        expect(result.status).toBe("unhealthy");
        expect(result.services.redis.status).toBe("unhealthy");
    });

    // 4. Redis connection error
    test("should return disconnected when Redis ping throws an error", async () => {
        redisConnection.ping.mockRejectedValue(
            new Error("Redis connection failed")
        );

        const worker = {
            isRunning: jest.fn().mockReturnValue(true)
        };

        const result = await getSystemHealth(worker);

        expect(result.status).toBe("unhealthy");
        expect(result.services.redis.status).toBe("disconnected");
        expect(result.services.redis.message).toBe(
            "Redis connection failed"
        );
    });

    // 5. Notification worker not initialized
    test("should return not_initialized when worker is missing", async () => {
        const result = await getSystemHealth(null);

        expect(result.status).toBe("unhealthy");
        expect(result.services.notificationWorker.status).toBe(
            "not_initialized"
        );
    });

    // 6. Notification worker stopped
    test("should return stopped when worker is not running", async () => {
        const worker = {
            isRunning: jest.fn().mockReturnValue(false)
        };

        const result = await getSystemHealth(worker);

        expect(result.status).toBe("unhealthy");
        expect(result.services.notificationWorker.status).toBe("stopped");
    });

});