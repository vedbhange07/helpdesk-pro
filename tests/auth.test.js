require("dotenv").config();
jest.setTimeout(120000);
const request = require("supertest");
const mongoose = require("mongoose");
const os = require("os");
const { MongoMemoryServer } = require("mongodb-memory-server");

const app = require("../app");
const User = require("../models/User");

let mongoServer;

beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();

    const mongoUri = mongoServer.getUri();

   await mongoose.connect(mongoUri, {
    runtimeAdapters: {
        os: os
    }
});
    // Ensure unique indexes are created before tests
    await User.init();
});

afterEach(async () => {
    if (mongoose.connection.readyState === 1) {
        await User.deleteMany({});
    }
});

afterAll(async () => {
    if (mongoose.connection.readyState === 1) {
        await mongoose.connection.dropDatabase();
        await mongoose.connection.close();
    }

    if (mongoServer) {
        await mongoServer.stop();
    }
});

describe("Authentication API Tests", () => {

    // REGISTER TESTS

    test("should register a new user successfully", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test Customer",
                email: "test@example.com",
                password: "Password123"
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.token).toBeDefined();
        expect(response.body.user.email).toBe("test@example.com");
        expect(response.body.user.role).toBe("customer");
    });

    test("should reject duplicate email registration", async () => {
        await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test Customer",
                email: "test@example.com",
                password: "Password123"
            });

        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Another Customer",
                email: "test@example.com",
                password: "Password123"
            });

        expect(response.statusCode).toBe(409);
        expect(response.body.success).toBe(false);
    });

    test("should reject invalid registration data", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "A",
                email: "invalid-email",
                password: "123"
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors.length).toBeGreaterThan(0);
    });

    test("should store hashed password instead of plain text", async () => {
        await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test Customer",
                email: "test@example.com",
                password: "Password123"
            });

        const user = await User.findOne({
            email: "test@example.com"
        }).select("+password");

        expect(user).toBeDefined();
        expect(user.password).not.toBe("Password123");
        expect(user.password).toMatch(/^\$2[aby]\$/);
    });


    // LOGIN TESTS

    test("should login successfully with correct credentials", async () => {
        await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test Customer",
                email: "test@example.com",
                password: "Password123"
            });

        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "test@example.com",
                password: "Password123"
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.token).toBeDefined();
        expect(response.body.user.email).toBe("test@example.com");
    });

    test("should reject login with incorrect password", async () => {
        await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test Customer",
                email: "test@example.com",
                password: "Password123"
            });

        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "test@example.com",
                password: "WrongPassword123"
            });

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
    });

    test("should reject login for non-existent user", async () => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "unknown@example.com",
                password: "Password123"
            });

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
    });


    // PROTECTED PROFILE TESTS

    test("should reject profile access without token", async () => {
        const response = await request(app)
            .get("/api/auth/me");

        expect(response.statusCode).toBe(401);
    });

    test("should allow profile access with valid token", async () => {
        const registerResponse = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test Customer",
                email: "test@example.com",
                password: "Password123"
            });

        const token = registerResponse.body.token;

        const response = await request(app)
            .get("/api/auth/me")
            .set("Authorization", `Bearer ${token}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.user.email).toBe("test@example.com");
    });

});