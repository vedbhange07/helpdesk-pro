describe("Redis Options Tests", () => {
    const originalEnv = { ...process.env };

    beforeEach(() => {
        jest.resetModules();

        delete process.env.REDIS_HOST;
        delete process.env.REDIS_PORT;
        delete process.env.REDIS_USERNAME;
        delete process.env.REDIS_PASSWORD;
        delete process.env.REDIS_TLS;
    });

    afterAll(() => {
        process.env = { ...originalEnv };
    });

    test("Should use default Redis configuration", () => {
        const redisOptions = require("../config/redisOptions");

        expect(redisOptions.host).toBe("127.0.0.1");
        expect(redisOptions.port).toBe(6379);
        expect(redisOptions.maxRetriesPerRequest).toBe(null);
        expect(redisOptions.tls).toBeUndefined();
    });

    test("Should use custom Redis host and port", () => {
        process.env.REDIS_HOST = "redis.example.com";
        process.env.REDIS_PORT = "6380";

        const redisOptions = require("../config/redisOptions");

        expect(redisOptions.host).toBe("redis.example.com");
        expect(redisOptions.port).toBe(6380);
    });

    test("Should configure Redis username and password when provided", () => {
        process.env.REDIS_USERNAME = "test-user";
        process.env.REDIS_PASSWORD = "test-password";

        const redisOptions = require("../config/redisOptions");

        expect(redisOptions.username).toBe("test-user");
        expect(redisOptions.password).toBe("test-password");
    });

    test("Should enable TLS when REDIS_TLS is true", () => {
        process.env.REDIS_TLS = "true";

        const redisOptions = require("../config/redisOptions");

        expect(redisOptions.tls).toEqual({});
    });

    test("Should not enable TLS when REDIS_TLS is false", () => {
        process.env.REDIS_TLS = "false";

        const redisOptions = require("../config/redisOptions");

        expect(redisOptions.tls).toBeUndefined();
    });

    test("Should calculate Redis retry delay correctly", () => {
        const redisOptions = require("../config/redisOptions");

        expect(redisOptions.retryStrategy(1)).toBe(500);
        expect(redisOptions.retryStrategy(5)).toBe(2500);
        expect(redisOptions.retryStrategy(10)).toBe(5000);
        expect(redisOptions.retryStrategy(20)).toBe(5000);
    });
});