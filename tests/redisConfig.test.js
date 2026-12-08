
const mockRedisInstance = {
    on: jest.fn()
};

jest.mock("ioredis", () => {
    return jest.fn(() => mockRedisInstance);
});

jest.mock("../utils/logger", () => ({
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn()
}));

let IORedis;
let logger;

describe("Redis Configuration Tests", () => {
    let redisConnection;

    beforeEach(() => {
        jest.clearAllMocks();
        jest.resetModules();

        IORedis = require("ioredis");
        logger = require("../utils/logger");

        delete process.env.REDIS_HOST;
        delete process.env.REDIS_PORT;
    });

    afterEach(() => {
        delete process.env.REDIS_HOST;
        delete process.env.REDIS_PORT;
    });

    test("Should create Redis connection with default settings", () => {
        redisConnection = require("../config/redis");

        expect(IORedis).toHaveBeenCalledWith(
            expect.objectContaining({
                host: "127.0.0.1",
                port: 6379,
                maxRetriesPerRequest: null,
                retryStrategy: expect.any(Function)
            })
        );

        expect(redisConnection).toBe(mockRedisInstance);
    });

    test("Should use custom Redis host and port", () => {
        process.env.REDIS_HOST = "redis.example.com";
        process.env.REDIS_PORT = "6380";

        redisConnection = require("../config/redis");

        expect(IORedis).toHaveBeenCalledWith(
            expect.objectContaining({
                host: "redis.example.com",
                port: 6380,
                maxRetriesPerRequest: null,
                retryStrategy: expect.any(Function)
            })
        );
    });

    test("Should register all Redis event handlers", () => {
        redisConnection = require("../config/redis");

        expect(redisConnection.on).toHaveBeenCalledTimes(4);

        expect(redisConnection.on).toHaveBeenCalledWith(
            "connect",
            expect.any(Function)
        );

        expect(redisConnection.on).toHaveBeenCalledWith(
            "error",
            expect.any(Function)
        );

        expect(redisConnection.on).toHaveBeenCalledWith(
            "close",
            expect.any(Function)
        );

        expect(redisConnection.on).toHaveBeenCalledWith(
            "reconnecting",
            expect.any(Function)
        );
    });

    test("Should log successful Redis connection", () => {
        require("../config/redis");

        const connectHandler = mockRedisInstance.on.mock.calls
            .find(([event]) => event === "connect")[1];

        connectHandler();

        expect(logger.info).toHaveBeenCalledWith(
            "Redis connected successfully",
            {
                host: "127.0.0.1",
                port: 6379
            }
        );
    });

    test("Should log Redis connection errors", () => {
        require("../config/redis");

        const errorHandler = mockRedisInstance.on.mock.calls
            .find(([event]) => event === "error")[1];

        errorHandler(new Error("Redis unavailable"));

        expect(logger.error).toHaveBeenCalledWith(
            "Redis connection error",
            {
                message: "Redis unavailable"
            }
        );
    });

    test("Should log when Redis connection closes", () => {
        require("../config/redis");

        const closeHandler = mockRedisInstance.on.mock.calls
            .find(([event]) => event === "close")[1];

        closeHandler();

        expect(logger.warn).toHaveBeenCalledWith(
            "Redis connection closed"
        );
    });

    test("Should log when Redis reconnects", () => {
        require("../config/redis");

        const reconnectHandler = mockRedisInstance.on.mock.calls
            .find(([event]) => event === "reconnecting")[1];

        reconnectHandler();

        expect(logger.warn).toHaveBeenCalledWith(
            "Redis reconnecting"
        );
    });
});
