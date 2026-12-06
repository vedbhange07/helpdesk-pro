
require("dotenv").config();

const mongoose = require("mongoose");
const User = require("../models/User");
const Notification = require("../models/Notification");
const logger = require("../utils/logger");

// Store mocked BullMQ worker instances
const mockWorkerInstances = [];

jest.mock("bullmq", () => ({
    Worker: jest.fn((queueName, processor, options) => {
        const worker = {
            queueName,
            processor,
            options,
            on: jest.fn()
        };

        mockWorkerInstances.push(worker);

        return worker;
    })
}));

const createNotificationWorker = require("../workers/notificationWorker");

jest.setTimeout(30000);

let recipientId;

beforeAll(async () => {
    const testUri = process.env.TEST_MONGO_URI;

    if (!testUri) {
        throw new Error("TEST_MONGO_URI is missing from .env");
    }

    const parsedUri = new URL(testUri);

    if (parsedUri.pathname !== "/helpdeskpro_test") {
        throw new Error("Wrong test database!");
    }

    await mongoose.connect(testUri, {
        serverSelectionTimeoutMS: 5000,
        runtimeAdapters: {
            os: require("os")
        }
    });

    await Notification.init();
});

beforeEach(() => {
    recipientId = new mongoose.Types.ObjectId();
    mockWorkerInstances.length = 0;

    jest.spyOn(console, "log").mockImplementation(() => {});
    jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(async () => {
    await Notification.deleteMany({
        recipient: recipientId
    });

    jest.restoreAllMocks();
});

afterAll(async () => {
    await mongoose.disconnect();
});

describe("Notification Worker Tests", () => {

    // 1. Verify worker initialization
    test("Should initialize the notification worker correctly", () => {
        const io = {
            to: jest.fn().mockReturnValue({
                emit: jest.fn()
            })
        };

        const worker = createNotificationWorker(io);

        expect(worker).toBeDefined();
        expect(worker.queueName).toBe("notificationQueue");
        expect(worker.options.concurrency).toBe(5);
        expect(worker.on).toHaveBeenCalledWith(
            "completed",
            expect.any(Function)
        );
        expect(worker.on).toHaveBeenCalledWith(
            "failed",
            expect.any(Function)
        );
        expect(worker.on).toHaveBeenCalledWith(
            "error",
            expect.any(Function)
        );
    });

    // 2. Save notification in MongoDB
    test("Should save a notification in MongoDB", async () => {
        const emit = jest.fn();

        const io = {
            to: jest.fn().mockReturnValue({ emit })
        };

        createNotificationWorker(io);

        const worker = mockWorkerInstances[0];

        const result = await worker.processor({
            id: "job-201",
            data: {
                recipient: recipientId.toString(),
                sender: null,
                ticket: null,
                type: "ticket_assigned",
                message: "Your ticket has been assigned"
            }
        });

        const savedNotification = await Notification.findOne({
            recipient: recipientId
        });

        expect(savedNotification).toBeDefined();
        expect(savedNotification.type).toBe("ticket_assigned");
        expect(savedNotification.message)
            .toBe("Your ticket has been assigned");

        expect(result.success).toBe(true);
        expect(result.notificationId)
            .toBe(savedNotification._id.toString());
    });

    // 3. Deliver notification through Socket.IO
    test("Should emit notification to the correct user room", async () => {
        const emit = jest.fn();

        const io = {
            to: jest.fn().mockReturnValue({ emit })
        };

        createNotificationWorker(io);

        const worker = mockWorkerInstances[0];

        await worker.processor({
            id: "job-202",
            data: {
                recipient: recipientId.toString(),
                sender: null,
                ticket: null,
                type: "new_message",
                message: "You received a new message"
            }
        });

        expect(io.to).toHaveBeenCalledWith(
            `user:${recipientId.toString()}`
        );

        expect(emit).toHaveBeenCalledWith(
            "new_notification",
            expect.objectContaining({
                message: "You received a new message",
                type: "new_message"
            })
        );
    });

    // 4. Do not emit when MongoDB saving fails
    test("Should not emit notification if MongoDB save fails", async () => {
        const emit = jest.fn();

        const io = {
            to: jest.fn().mockReturnValue({ emit })
        };

        createNotificationWorker(io);

        const worker = mockWorkerInstances[0];

        await expect(
            worker.processor({
                id: "job-203",
                data: {
                    recipient: recipientId.toString(),
                    sender: null,
                    ticket: null,
                    type: "invalid_type",
                    message: "Invalid notification"
                }
            })
        ).rejects.toThrow();

        expect(emit).not.toHaveBeenCalled();

        const savedNotification = await Notification.findOne({
            recipient: recipientId
        });

        expect(savedNotification).toBeNull();
    });
        // 5. Prevent duplicate notifications during retries
    test("Should not create duplicate notifications when the same job is processed again", async () => {
        const emit = jest.fn();

        const io = {
            to: jest.fn().mockReturnValue({ emit })
        };

        createNotificationWorker(io);

        const worker = mockWorkerInstances[0];

        const job = {
            id: "job-204",
            data: {
                recipient: recipientId.toString(),
                sender: null,
                ticket: null,
                type: "ticket_assigned",
                message: "Your ticket has been assigned"
            }
        };

        // First processing
        await worker.processor(job);

        // Second processing (simulating retry)
        await worker.processor(job);

        const notifications = await Notification.find({
            jobId: "job-204"
        });

        expect(notifications).toHaveLength(1);

        // Notification should be emitted only once
        expect(emit).toHaveBeenCalledTimes(1);
    });
        // 6. Test completed event
    test("Should log when a notification job completes", () => {
        const io = {
            to: jest.fn()
        };

        createNotificationWorker(io);

        const worker = mockWorkerInstances[0];

        const completedHandler = worker.on.mock.calls
            .find(call => call[0] === "completed")[1];

        const job = {
            id: "job-205"
        };

        const loggerSpy = jest.spyOn(logger, "info");

        completedHandler(job);

        expect(loggerSpy).toHaveBeenCalledWith(
            "Notification job completed",
            { jobId: "job-205" }
        );
    });

    // 7. Test failed event
    test("Should log when a notification job fails", () => {
        const io = {
            to: jest.fn()
        };

        createNotificationWorker(io);

        const worker = mockWorkerInstances[0];

        const failedHandler = worker.on.mock.calls
            .find(call => call[0] === "failed")[1];

        const job = {
            id: "job-206",
            attemptsMade: 2,
            opts: {
                attempts: 3
            }
        };

        const error = new Error("Notification processing failed");

        const loggerSpy = jest.spyOn(logger, "error");

        failedHandler(job, error);

        expect(loggerSpy).toHaveBeenCalledWith(
            "Notification job failed",
            {
                jobId: "job-206",
                attemptsMade: 2,
                maxAttempts: 3,
                message: error.message,
                stack: error.stack
            }
        );
    });

    // 8. Test failed event without job details
    test("Should handle failed event when job is undefined", () => {
        const io = {
            to: jest.fn()
        };

        createNotificationWorker(io);

        const worker = mockWorkerInstances[0];

        const failedHandler = worker.on.mock.calls
            .find(call => call[0] === "failed")[1];

        const error = new Error("Unknown job failure");

        const loggerSpy = jest.spyOn(logger, "error");

        failedHandler(undefined, error);

        expect(loggerSpy).toHaveBeenCalledWith(
            "Notification job failed",
            {
                jobId: undefined,
                attemptsMade: undefined,
                maxAttempts: undefined,
                message: error.message,
                stack: error.stack
            }
        );
    });

    // 9. Test worker error event
    test("Should log notification worker errors", () => {
        const io = {
            to: jest.fn()
        };

        createNotificationWorker(io);

        const worker = mockWorkerInstances[0];

        const errorHandler = worker.on.mock.calls
            .find(call => call[0] === "error")[1];

        const error = new Error("Redis connection failed");

        const loggerSpy = jest.spyOn(logger, "error");

        errorHandler(error);

        expect(loggerSpy).toHaveBeenCalledWith(
            "Notification worker error",
            {
                message: error.message,
                stack: error.stack
            }
        );
    });

});
