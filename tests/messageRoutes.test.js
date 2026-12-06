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
            _id: "507f1f77bcf86cd799439011",
            role: req.headers["x-role"] || "customer"
        };

        next();
    })
);

jest.mock("../controllers/messageController", () => ({
    sendMessage: jest.fn((req, res) =>
        res.status(201).json({
            success: true,
            message: "Message sent"
        })
    ),

    getMessages: jest.fn((req, res) =>
        res.status(200).json({
            success: true,
            message: "Messages retrieved"
        })
    )
}));

const messageRoutes = require("../routes/messageRoutes");
const protect = require("../middleware/authMiddleware");
const {
    sendMessage,
    getMessages
} = require("../controllers/messageController");

describe("Message Routes Tests", () => {

    let app;

    const validTicketId = "507f1f77bcf86cd799439011";

    beforeEach(() => {
        jest.clearAllMocks();

        app = express();
        app.use(express.json());
        app.use("/api/tickets", messageRoutes);
    });

    describe("POST /:ticketId/messages", () => {

        test("should send a message successfully", async () => {
            const response = await request(app)
                .post(`/api/tickets/${validTicketId}/messages`)
                .send({
                    message: "Hello, I need help."
                });

            expect(response.status).toBe(201);
            expect(response.body.success).toBe(true);
            expect(sendMessage).toHaveBeenCalledTimes(1);
        });

        test("should reject unauthenticated requests", async () => {
            const response = await request(app)
                .post(`/api/tickets/${validTicketId}/messages`)
                .set("Authorization", "Bearer invalid")
                .send({
                    message: "Hello"
                });

            expect(response.status).toBe(401);
            expect(sendMessage).not.toHaveBeenCalled();
        });

        test("should reject users with invalid roles", async () => {
            const response = await request(app)
                .post(`/api/tickets/${validTicketId}/messages`)
                .set("x-role", "guest")
                .send({
                    message: "Hello"
                });

            expect(response.status).toBe(403);
            expect(sendMessage).not.toHaveBeenCalled();
        });

        test("should reject invalid ticket ID", async () => {
            const response = await request(app)
                .post("/api/tickets/invalid-id/messages")
                .send({
                    message: "Hello"
                });

            expect(response.status).toBe(400);
            expect(sendMessage).not.toHaveBeenCalled();
        });

        test("should reject missing message", async () => {
            const response = await request(app)
                .post(`/api/tickets/${validTicketId}/messages`)
                .send({});

            expect(response.status).toBe(400);
            expect(sendMessage).not.toHaveBeenCalled();
        });

        test("should reject empty message", async () => {
            const response = await request(app)
                .post(`/api/tickets/${validTicketId}/messages`)
                .send({
                    message: "   "
                });

            expect(response.status).toBe(400);
            expect(sendMessage).not.toHaveBeenCalled();
        });

        test("should reject non-string message", async () => {
            const response = await request(app)
                .post(`/api/tickets/${validTicketId}/messages`)
                .send({
                    message: 12345
                });

            expect(response.status).toBe(400);
            expect(sendMessage).not.toHaveBeenCalled();
        });

        test("should reject messages exceeding 2000 characters", async () => {
            const response = await request(app)
                .post(`/api/tickets/${validTicketId}/messages`)
                .send({
                    message: "a".repeat(2001)
                });

            expect(response.status).toBe(400);
            expect(sendMessage).not.toHaveBeenCalled();
        });

    });

    describe("GET /:ticketId/messages", () => {

        test("should retrieve messages successfully", async () => {
            const response = await request(app)
                .get(`/api/tickets/${validTicketId}/messages`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(getMessages).toHaveBeenCalledTimes(1);
        });

        test("should reject unauthenticated requests", async () => {
            const response = await request(app)
                .get(`/api/tickets/${validTicketId}/messages`)
                .set("Authorization", "Bearer invalid");

            expect(response.status).toBe(401);
            expect(getMessages).not.toHaveBeenCalled();
        });

        test("should reject users with invalid roles", async () => {
            const response = await request(app)
                .get(`/api/tickets/${validTicketId}/messages`)
                .set("x-role", "guest");

            expect(response.status).toBe(403);
            expect(getMessages).not.toHaveBeenCalled();
        });

        test("should reject invalid ticket ID", async () => {
            const response = await request(app)
                .get("/api/tickets/invalid-id/messages");

            expect(response.status).toBe(400);
            expect(getMessages).not.toHaveBeenCalled();
        });

    });

});