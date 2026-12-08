
require("dotenv").config();

const http = require("http");
const mongoose = require("mongoose");
const { Server } = require("socket.io");
const { io: socketClient } = require("socket.io-client");

const User = require("../models/User");
const Notification = require("../models/Notification");
const generateToken = require("../utils/generateToken");

// Capture the worker processor without connecting to Redis.
const mockWorkerInstances = [];

jest.mock("bullmq", () => ({
    Queue: jest.fn(() => ({
        add: jest.fn(),
        getJob: jest.fn(),
        getJobs: jest.fn(),
        getJobCounts: jest.fn(),
        close: jest.fn(),
        on: jest.fn()
    })),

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
const createNotificationWorker =
    require("../workers/notificationWorker");

const socketHandler = require("../sockets/socketHandler");

jest.setTimeout(30000);

let httpServer;
let ioServer;
let client;
let redisConnection;
let notificationQueue;
let recipient;
let recipientToken;
let worker;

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

    await User.init();
    await Notification.init();

    // Start a real Socket.IO server.
    httpServer = http.createServer();

    ioServer = new Server(httpServer, {
        cors: {
            origin: "*"
        }
    });

    socketHandler(ioServer);

    await new Promise((resolve, reject) => {
        httpServer.once("error", reject);
        httpServer.listen(0, "127.0.0.1", resolve);
    });
});

beforeEach(async () => {
    mockWorkerInstances.length = 0;

    recipient = await User.create({
        name: "Integration Recipient",
        email: "integrationrecipient@test.com",
        password: "Password123",
        role: "customer"
    });

    recipientToken = generateToken(recipient._id);

    // Initialize worker using the real Socket.IO server.
    createNotificationWorker(ioServer);

    worker = mockWorkerInstances[0];
});

afterEach(async () => {
    if (client) {
        client.disconnect();
        client = null;
    }

    if (recipient) {
        await Notification.deleteMany({
            recipient: recipient._id
        });

        await User.deleteOne({
            _id: recipient._id
        });
    }
});

afterAll(async () => {
    if (ioServer) {
        await new Promise(resolve => {
            ioServer.close(resolve);
        });
    }

    if (notificationQueue) {
        await notificationQueue.close();
        notificationQueue = null;
    }

    await mongoose.disconnect();

    if (redisConnection) {
        redisConnection.disconnect();
    }
});
describe("Notification End-to-End Integration Tests", () => {

    // 1. Authenticate a real Socket.IO client
    test("Should authenticate a client using JWT", async () => {
        const address = httpServer.address();

        client = socketClient(
            `http://127.0.0.1:${address.port}`,
            {
                auth: {
                    token: recipientToken
                },
                transports: ["websocket"],
                reconnection: false
            }
        );

        await new Promise((resolve, reject) => {
            client.once("connect", resolve);
            client.once("connect_error", reject);
        });

        expect(client.connected).toBe(true);
    });

    // 2. Reject a client without a valid token
    test("Should reject a Socket.IO client without authentication", async () => {
        const address = httpServer.address();

        client = socketClient(
            `http://127.0.0.1:${address.port}`,
            {
                transports: ["websocket"],
                reconnection: false
            }
        );

        const error = await new Promise(resolve => {
            client.once("connect_error", resolve);
        });

        expect(error.message).toBe("Authentication required");
        expect(client.connected).toBe(false);
    });

    // 3. Process a job and receive a real Socket.IO notification
    test("Should save and deliver a notification to the authenticated client", async () => {
        const address = httpServer.address();

        client = socketClient(
            `http://127.0.0.1:${address.port}`,
            {
                auth: {
                    token: recipientToken
                },
                transports: ["websocket"],
                reconnection: false
            }
        );

        await new Promise((resolve, reject) => {
            client.once("connect", resolve);
            client.once("connect_error", reject);
        });

        const notificationPromise = new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error("Notification event was not received"));
            }, 5000);

            client.once("new_notification", notification => {
                clearTimeout(timeout);
                resolve(notification);
            });
        });

        const jobResult = await worker.processor({
            id: "integration-job-301",
            data: {
                recipient: recipient._id.toString(),
                sender: null,
                ticket: null,
                type: "ticket_assigned",
                message: "Your ticket has been assigned"
            }
        });

        const receivedNotification = await notificationPromise;

        expect(jobResult.success).toBe(true);

        expect(receivedNotification.message)
            .toBe("Your ticket has been assigned");

        expect(receivedNotification.type)
            .toBe("ticket_assigned");

        const savedNotification = await Notification.findById(
            jobResult.notificationId
        );

        expect(savedNotification).toBeDefined();
        expect(savedNotification.recipient.toString())
            .toBe(recipient._id.toString());
    });

    // 4. Verify the notification is available through the API
    test("Should retrieve the processed notification through the REST API", async () => {
        const address = httpServer.address();

        client = socketClient(
            `http://127.0.0.1:${address.port}`,
            {
                auth: {
                    token: recipientToken
                },
                transports: ["websocket"],
                reconnection: false
            }
        );

        await new Promise((resolve, reject) => {
            client.once("connect", resolve);
            client.once("connect_error", reject);
        });

        await worker.processor({
            id: "integration-job-302",
            data: {
                recipient: recipient._id.toString(),
                sender: null,
                ticket: null,
                type: "status_changed",
                message: "Your ticket status has changed"
            }
        });

        const app = require("../app");
        notificationQueue = require("../queues/notificationQueue");
        redisConnection = require("../config/redis");
        const request = require("supertest");

        const response = await request(app)
            .get("/api/notifications")
            .set("Authorization", `Bearer ${recipientToken}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.count).toBe(1);
        expect(response.body.notifications[0].message)
        .toBe("Your ticket status has changed");
    });
        // 5. Prevent duplicate delivery during job retries
    test("Should not deliver duplicate notifications when the same job is processed twice", async () => {
        const address = httpServer.address();

        client = socketClient(
            `http://127.0.0.1:${address.port}`,
            {
                auth: {
                    token: recipientToken
                },
                transports: ["websocket"],
                reconnection: false
            }
        );

        await new Promise((resolve, reject) => {
            client.once("connect", resolve);
            client.once("connect_error", reject);
        });

        const receivedNotifications = [];

        client.on("new_notification", notification => {
            receivedNotifications.push(notification);
        });

        const job = {
            id: "integration-job-303",
            data: {
                recipient: recipient._id.toString(),
                sender: null,
                ticket: null,
                type: "ticket_assigned",
                message: "Duplicate prevention test"
            }
        };

        await worker.processor(job);
        await worker.processor(job);

        // Allow Socket.IO events to be delivered.
        await new Promise(resolve => setTimeout(resolve, 300));

        const savedNotifications = await Notification.find({
            jobId: "integration-job-303"
        });

        expect(savedNotifications).toHaveLength(1);
        expect(receivedNotifications).toHaveLength(1);
    });

});
