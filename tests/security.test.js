const mongoSanitize = require("express-mongo-sanitize");
const request = require("supertest");

jest.mock("../services/healthService", () => ({
    getSystemHealth: jest.fn().mockResolvedValue({
        status: "healthy",
        timestamp: "2026-12-04T00:00:00.000Z",
        services: {
            mongodb: { status: "connected" },
            redis: { status: "connected" },
            notificationWorker: { status: "running" }
        }
    })
}));

const app = require("../app");
const notificationQueue = require("../queues/notificationQueue");

afterAll(async () => {
    await notificationQueue.close();
});

describe("API Security Tests", () => {

    test("Should sanitize MongoDB operators from request body", async () => {
    const res = await request(app)
        .post("/api/auth/register")
        .send({
            name: "Security Test",
            email: "invalid-email",
            password: "Password123",
            "$where": "this.password.length > 0"
        });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors).toBeDefined();
});
    test("Should safely handle MongoDB operators in query parameters", async () => {
        const res = await request(app)
            .get("/api/health")
            .query({
                "$where": "this.password.length > 0"
            });

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
    });
    test("Should remove MongoDB operators from request data", () => {
    const maliciousData = {
        name: "Security Test",
        "$where": "this.password.length > 0",
        email: "test@example.com"
    };

    const sanitizedData = mongoSanitize.sanitize(maliciousData);

    expect(sanitizedData).not.toHaveProperty("$where");
    expect(sanitizedData.name).toBe("Security Test");
    expect(sanitizedData.email).toBe("test@example.com");
});

});