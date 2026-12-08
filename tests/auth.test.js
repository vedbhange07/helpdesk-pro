
require("dotenv").config();

const request = require("supertest");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const app = require("../app");
const redisConnection = require("../config/redis");
const notificationQueue = require("../queues/notificationQueue");
const User = require("../models/User");

jest.setTimeout(30000);

beforeAll(async () => {
    console.log("TEST 1: Reading test URI");

    const testUri = process.env.TEST_MONGO_URI;

    if (!testUri) {
        throw new Error("TEST_MONGO_URI is missing from .env");
    }

    const parsedUri = new URL(testUri);

    if (parsedUri.pathname !== "/helpdeskpro_test") {
        throw new Error("Wrong test database!");
    }

    console.log("TEST 2: URI validation passed");
    console.log("TEST 3: Connecting Mongoose...");

   await mongoose.connect(testUri, {
    serverSelectionTimeoutMS: 5000,
    runtimeAdapters: {
        os: require("os")
    }
});
    console.log("TEST 4: Mongoose connected");

    await User.init();

    console.log("TEST 5: User indexes initialized");
}, 15000);

afterEach(async () => {
    if (mongoose.connection.readyState === 1) {
        await User.deleteMany({});
    }
});

afterAll(async () => {
    await notificationQueue.close();
    await mongoose.disconnect();
    redisConnection.disconnect();
});
describe("Authentication API Tests", () => {

    // 1. Register a new user
    test("Should register a new user", async () => {
        const res = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User",
                email: "test@example.com",
                password: "Password123"
            });

        expect(res.statusCode).toBe(201);
        expect(res.body.success).toBe(true);
        expect(res.body.token).toBeDefined();
        expect(res.body.user.email).toBe("test@example.com");
        expect(res.body.user.role).toBe("customer");
    });

    // 2. Duplicate registration
    test("Should reject duplicate email registration", async () => {
        await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User",
                email: "duplicate@example.com",
                password: "Password123"
            });

        const res = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Another User",
                email: "duplicate@example.com",
                password: "Password123"
            });

        expect(res.statusCode).toBe(409);
        expect(res.body.success).toBe(false);
    });

    // 3. Invalid registration data
    test("Should reject invalid registration data", async () => {
        const res = await request(app)
            .post("/api/auth/register")
            .send({
                name: "A",
                email: "invalid-email",
                password: "123"
            });

        expect(res.statusCode).toBe(400);
        expect(res.body.success).toBe(false);
        expect(res.body.errors).toBeDefined();
    });

    // 4. Password should be hashed
    test("Should store hashed password instead of plain text", async () => {
        await request(app)
            .post("/api/auth/register")
            .send({
                name: "Hash User",
                email: "hash@example.com",
                password: "Password123"
            });

        const user = await User.findOne({
            email: "hash@example.com"
            }).select("+password");

        expect(user).toBeDefined();
        expect(user.password).not.toBe("Password123");
        expect(user.password).toMatch(/^\$2[aby]\$/);
    });

    // 5. Login with valid credentials
    test("Should login with valid credentials", async () => {
        await request(app)
            .post("/api/auth/register")
            .send({
                name: "Login User",
                email: "login@example.com",
                password: "Password123"
            });

        const res = await request(app)
            .post("/api/auth/login")
            .send({
                email: "login@example.com",
                password: "Password123"
            });

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.token).toBeDefined();
        expect(res.body.user.email).toBe("login@example.com");
    });

    // 6. Wrong password
    test("Should reject login with incorrect password", async () => {
        await request(app)
            .post("/api/auth/register")
            .send({
                name: "Wrong Password User",
                email: "wrongpass@example.com",
                password: "Password123"
            });

        const res = await request(app)
            .post("/api/auth/login")
            .send({
                email: "wrongpass@example.com",
                password: "WrongPassword123"
            });

        expect(res.statusCode).toBe(401);
        expect(res.body.success).toBe(false);
    });

    // 7. Non-existent user
    test("Should reject login for non-existent user", async () => {
        const res = await request(app)
            .post("/api/auth/login")
            .send({
                email: "notfound@example.com",
                password: "Password123"
            });

        expect(res.statusCode).toBe(401);
        expect(res.body.success).toBe(false);
    });

    // 8. Protected profile without token
    test("Should reject profile access without token", async () => {
        const res = await request(app)
            .get("/api/auth/me");

        expect(res.statusCode).toBe(401);
    });

    // 9. Protected profile with valid token
    test("Should allow profile access with valid token", async () => {
        const registerRes = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Profile User",
                email: "profile@example.com",
                password: "Password123"
            });

        const token = registerRes.body.token;

        const res = await request(app)
            .get("/api/auth/me")
            .set("Authorization", `Bearer ${token}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.user.email).toBe("profile@example.com");
    });

});
