const mockOn = jest.fn();

const mockQueueInstance = {
    on: mockOn
};

jest.mock("bullmq", () => ({
    Queue: jest.fn(() => mockQueueInstance)
}));

jest.mock("../utils/logger", () => ({
    error: jest.fn()
}));

const { Queue } = require("bullmq");
const logger = require("../utils/logger");
const notificationQueue = require("../queues/notificationQueue");

describe("Notification Queue Configuration Tests", () => {

    

    // 1. Verify queue initialization
    test("Should initialize the notification queue", () => {
        expect(Queue).toHaveBeenCalledWith(
            "notificationQueue",
            expect.any(Object)
        );

        expect(notificationQueue).toBe(mockQueueInstance);
    });

    // 2. Verify retry configuration
    test("Should configure five attempts with exponential backoff", () => {
        const options = Queue.mock.calls[0][1];

        expect(options.defaultJobOptions.attempts).toBe(5);

        expect(options.defaultJobOptions.backoff).toEqual({
            type: "exponential",
            delay: 2000
        });
    });

    // 3. Verify job cleanup configuration
    test("Should configure completed and failed job retention", () => {
        const options = Queue.mock.calls[0][1];

        expect(options.defaultJobOptions.removeOnComplete).toBe(1000);
        expect(options.defaultJobOptions.removeOnFail).toBe(5000);
    });

    // 4. Verify Redis connection configuration
    test("Should configure Redis connection", () => {
        const options = Queue.mock.calls[0][1];

        expect(options.connection.host).toBe(
            process.env.REDIS_HOST || "127.0.0.1"
        );

        expect(options.connection.port).toBe(
            Number(process.env.REDIS_PORT) || 6379
        );

        expect(options.connection.maxRetriesPerRequest).toBeNull();
    });

    // 5. Verify queue error logging
    test("Should log queue errors through Winston", () => {
        const errorHandler = mockOn.mock.calls.find(
            call => call[0] === "error"
        )[1];

        const error = new Error("Redis connection failed");

        errorHandler(error);

        expect(logger.error).toHaveBeenCalledWith(
            "Notification queue error",
            {
                message: error.message,
                stack: error.stack
            }
        );
    });

}); 