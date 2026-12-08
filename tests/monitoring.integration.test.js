
require("dotenv").config();

const request = require("supertest");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const app = require("../app");
const redisConnection = require("../config/redis");
const notificationQueue = require("../queues/notificationQueue");
const User = require("../models/User");
const generateToken = require("../utils/generateToken");

jest.setTimeout(30000);

const endpoints = [
    {
        path: "/api/v1/monitoring/stats",
        name: "Monitoring statistics"
    },
    {
        path: "/api/v1/monitoring/endpoints",
        name: "Endpoint analytics"
    },
    {
        path: "/api/v1/monitoring/performance",
        name: "Performance report"
    },
    {
        path: "/api/v1/monitoring/dashboard",
        name: "Monitoring dashboard"
    }
];

const testEmails = [
    "monitoring.admin@test.com",
    "monitoring.customer@test.com"
];

let adminToken;
let customerToken;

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

    await User.deleteMany({
        email: { $in: testEmails }
    });

    const hashedPassword = await bcrypt.hash(
        "MonitoringTest123",
        10
    );

    const admin = await User.create({
        name: "Monitoring Admin",
        email: testEmails[0],
        password: hashedPassword,
        role: "admin"
    });

    const customer = await User.create({
        name: "Monitoring Customer",
        email: testEmails[1],
        password: hashedPassword,
        role: "customer"
    });

    adminToken = generateToken(admin._id);
    customerToken = generateToken(customer._id);
});

afterAll(async () => {
    if (mongoose.connection.readyState === 1) {
        await User.deleteMany({
            email: { $in: testEmails }
        });
        await mongoose.disconnect();
}
        await notificationQueue.close();
        redisConnection.disconnect();
});

describe("Monitoring API Integration Tests", () => {

    describe("Authentication and Authorization", () => {

        test.each(endpoints)(
            "$name should reject requests without a token",
            async ({ path }) => {
                const res = await request(app).get(path);

                expect(res.statusCode).toBe(401);
                expect(res.body.success).toBe(false);
            }
        );

        test.each(endpoints)(
            "$name should reject customer access",
            async ({ path }) => {
                const res = await request(app)
                    .get(path)
                    .set("Authorization", `Bearer ${customerToken}`);

                expect(res.statusCode).toBe(403);
                expect(res.body.success).toBe(false);
            }
        );

    });

    describe("Admin Access and Response Validation", () => {

        test.each(endpoints)(
            "$name should allow admin access",
            async ({ path }) => {
                const res = await request(app)
                    .get(path)
                    .set("Authorization", `Bearer ${adminToken}`);

                expect(res.statusCode).toBe(200);
                expect(res.body.success).toBe(true);
                expect(res.body.data).toBeDefined();
                expect(typeof res.body.data).toBe("object");
            }
        );

        test("Endpoint analytics should return endpoint information", async () => {
            const res = await request(app)
                .get("/api/v1/monitoring/endpoints")
                .set("Authorization", `Bearer ${adminToken}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.data.totalEndpoints).toEqual(
                expect.any(Number)
            );
            expect(Array.isArray(res.body.data.endpoints)).toBe(true);
        });

        test("Performance report should return endpoint rankings", async () => {
            const res = await request(app)
                .get("/api/v1/monitoring/performance")
                .set("Authorization", `Bearer ${adminToken}`);

            expect(res.statusCode).toBe(200);
            expect(
                Array.isArray(res.body.data.mostAccessedEndpoints)
            ).toBe(true);
            expect(
                Array.isArray(res.body.data.slowestEndpoints)
            ).toBe(true);
        });

        test("Dashboard should return overview and error analysis", async () => {
            const res = await request(app)
                .get("/api/v1/monitoring/dashboard")
                .set("Authorization", `Bearer ${adminToken}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.data.overview).toBeDefined();
            expect(res.body.data.errorAnalysis).toBeDefined();
            expect(res.body.data.performanceReport).toBeDefined();
            expect(res.body.data.healthStatus).toBeDefined();
        });

    });

});
