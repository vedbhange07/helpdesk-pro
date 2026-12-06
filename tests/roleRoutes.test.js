const request = require("supertest");
const express = require("express");

jest.mock("../middleware/authMiddleware", () =>
    jest.fn((req, res, next) => {
        if (req.headers.authorization === "Bearer invalid") {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        req.user = {
            role: req.headers["x-role"] || "customer"
        };

        next();
    })
);

const roleRoutes = require("../routes/roleRoutes");

describe("Role Routes Tests", () => {

    let app;

    beforeEach(() => {
        app = express();
        app.use("/api/roles", roleRoutes);
    });

    // ADMIN ROUTE
    describe("GET /api/roles/admin", () => {

        test("should allow admin access", async () => {
            const response = await request(app)
                .get("/api/roles/admin")
                .set("x-role", "admin");

            expect(response.status).toBe(200);
            expect(response.body).toEqual({
                success: true,
                message: "Welcome Admin! You have access."
            });
        });

        test("should reject agent access", async () => {
            const response = await request(app)
                .get("/api/roles/admin")
                .set("x-role", "agent");

            expect(response.status).toBe(403);
        });

        test("should reject customer access", async () => {
            const response = await request(app)
                .get("/api/roles/admin")
                .set("x-role", "customer");

            expect(response.status).toBe(403);
        });

    });

    // AGENT ROUTE
    describe("GET /api/roles/agent", () => {

        test("should allow admin access", async () => {
            const response = await request(app)
                .get("/api/roles/agent")
                .set("x-role", "admin");

            expect(response.status).toBe(200);
            expect(response.body).toEqual({
                success: true,
                message: "Welcome! You have agent access."
            });
        });

        test("should allow agent access", async () => {
            const response = await request(app)
                .get("/api/roles/agent")
                .set("x-role", "agent");

            expect(response.status).toBe(200);
        });

        test("should reject customer access", async () => {
            const response = await request(app)
                .get("/api/roles/agent")
                .set("x-role", "customer");

            expect(response.status).toBe(403);
        });

    });

    // CUSTOMER ROUTE
    describe("GET /api/roles/customer", () => {

        test("should allow customer access", async () => {
            const response = await request(app)
                .get("/api/roles/customer")
                .set("x-role", "customer");

            expect(response.status).toBe(200);
            expect(response.body).toEqual({
                success: true,
                message: "Welcome Customer! You have access."
            });
        });

        test("should reject admin access", async () => {
            const response = await request(app)
                .get("/api/roles/customer")
                .set("x-role", "admin");

            expect(response.status).toBe(403);
        });

        test("should reject agent access", async () => {
            const response = await request(app)
                .get("/api/roles/customer")
                .set("x-role", "agent");

            expect(response.status).toBe(403);
        });

    });

    // AUTHENTICATION
    describe("Authentication", () => {

        test("should reject unauthenticated admin request", async () => {
            const response = await request(app)
                .get("/api/roles/admin")
                .set("Authorization", "Bearer invalid");

            expect(response.status).toBe(401);
        });

        test("should reject unauthenticated agent request", async () => {
            const response = await request(app)
                .get("/api/roles/agent")
                .set("Authorization", "Bearer invalid");

            expect(response.status).toBe(401);
        });

        test("should reject unauthenticated customer request", async () => {
            const response = await request(app)
                .get("/api/roles/customer")
                .set("Authorization", "Bearer invalid");

            expect(response.status).toBe(401);
        });

    });

});