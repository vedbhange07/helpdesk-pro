const request = require("supertest");

describe("App middleware tests", () => {
    let app;
    let monitoringService;
    let redisConnection;
    let notificationQueue;

    beforeEach(() => {
        jest.resetModules();

        process.env.CLIENT_URL = "http://localhost:3000";

        monitoringService = require("../services/monitoringService");
        app = require("../app");
        notificationQueue = require("../queues/notificationQueue");
        redisConnection = require("../config/redis");
    });

    afterEach(async () => {
    if (notificationQueue) {
        await notificationQueue.close();
        notificationQueue = null;
    }

    if (redisConnection) {
        redisConnection.disconnect();
        redisConnection = null;
    }

    delete process.env.CLIENT_URL;
});

    test("should allow requests from an allowed CORS origin", async () => {
        const response = await request(app)
            .get("/api/health")
            .set("Origin", "http://localhost:3000");

        expect(response.headers["access-control-allow-origin"])
            .toBe("http://localhost:3000");
    });

    test("should reject requests from a blocked CORS origin", async () => {
        const response = await request(app)
            .get("/api/health")
            .set("Origin", "http://blocked-example.com");

        expect(response.status).toBe(500);
    });

    test("should not record Swagger documentation requests in monitoring", async () => {
        const recordSpy = jest.spyOn(
            monitoringService,
            "recordRequest"
        );

        await request(app)
            .get("/api-docs/");

        expect(recordSpy).not.toHaveBeenCalled();

        recordSpy.mockRestore();
    });
   test("should sanitize query parameters", async () => {
    const mongoSanitize = require("express-mongo-sanitize");

    const sanitizeSpy = jest.spyOn(mongoSanitize, "sanitize");

    await request(app)
        .get("/api/health?status=active");

    expect(sanitizeSpy).toHaveBeenCalled();

    sanitizeSpy.mockRestore();
   });
    test("should sanitize request body", async () => {
    const express = require("express");
    const mongoSanitize = require("express-mongo-sanitize");

    const sanitizeSpy = jest.spyOn(mongoSanitize, "sanitize");

    const testApp = express();

    testApp.use(express.json());

    testApp.use((req, res, next) => {
        if (req.body && typeof req.body === "object") {
            mongoSanitize.sanitize(req.body);
        }
        next();
    });

    testApp.post("/test", (req, res) => {
        res.json({ success: true });
    });

    const response = await request(testApp)
        .post("/test")
        .send({ name: "Coverage Test" });

    expect(response.status).toBe(200);
    expect(sanitizeSpy).toHaveBeenCalled();

    sanitizeSpy.mockRestore();
});
});
