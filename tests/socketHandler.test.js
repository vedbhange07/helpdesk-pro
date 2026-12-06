jest.mock("jsonwebtoken", () => ({
    verify: jest.fn()
}));

jest.mock("../models/User", () => ({
    findById: jest.fn()
}));

jest.mock("../models/Ticket", () => ({
    findById: jest.fn()
}));

const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const User = require("../models/User");
const Ticket = require("../models/Ticket");

const socketHandler = require("../sockets/socketHandler");

const createHarness = () => {
    const io = {
        use: jest.fn(),
        on: jest.fn()
    };

    const socket = {
        handshake: {
            auth: {}
        },
        join: jest.fn().mockResolvedValue(),
        emit: jest.fn(),
        on: jest.fn(),
        user: null
    };

    socketHandler(io);

    const authMiddleware = io.use.mock.calls[0][0];

    const connectionHandler = io.on.mock.calls.find(
        ([event]) => event === "connection"
    )[1];

    return {
        io,
        socket,
        authMiddleware,
        connectionHandler
    };
};

describe("Socket Handler Tests", () => {

    beforeEach(() => {
        jest.clearAllMocks();

        jest.spyOn(console, "log").mockImplementation(() => {});
        jest.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    // 1. Missing authentication token
    test("should reject connection when token is missing", async () => {
        const { socket, authMiddleware } = createHarness();

        const next = jest.fn();

        await authMiddleware(socket, next);

        expect(next).toHaveBeenCalledWith(
            new Error("Authentication required")
        );
        expect(jwt.verify).not.toHaveBeenCalled();
    });

    // 2. Invalid token
    test("should reject connection when token is invalid", async () => {
        const { socket, authMiddleware } = createHarness();

        socket.handshake.auth.token = "invalid-token";

        jwt.verify.mockImplementation(() => {
            throw new Error("Invalid token");
        });

        const next = jest.fn();

        await authMiddleware(socket, next);

        expect(next).toHaveBeenCalledWith(
            new Error("Invalid or expired token")
        );
    });

    // 3. User not found
    test("should reject connection when user does not exist", async () => {
        const { socket, authMiddleware } = createHarness();

        socket.handshake.auth.token = "valid-token";

        jwt.verify.mockReturnValue({ id: "user123" });

        User.findById.mockReturnValue({
            select: jest.fn().mockResolvedValue(null)
        });

        const next = jest.fn();

        await authMiddleware(socket, next);

        expect(next).toHaveBeenCalledWith(
            new Error("Invalid or inactive user")
        );
    });

    // 4. Inactive user
    test("should reject connection when user is inactive", async () => {
        const { socket, authMiddleware } = createHarness();

        socket.handshake.auth.token = "valid-token";

        jwt.verify.mockReturnValue({ id: "user123" });

        User.findById.mockReturnValue({
            select: jest.fn().mockResolvedValue({
                _id: "user123",
                isActive: false
            })
        });

        const next = jest.fn();

        await authMiddleware(socket, next);

        expect(next).toHaveBeenCalledWith(
            new Error("Invalid or inactive user")
        );
    });

    // 5. Successful authentication
    test("should authenticate an active user", async () => {
        const { socket, authMiddleware } = createHarness();

        const user = {
            _id: "user123",
            name: "Test User",
            email: "test@example.com",
            role: "customer",
            isActive: true
        };

        socket.handshake.auth.token = "valid-token";

        jwt.verify.mockReturnValue({ id: "user123" });

        User.findById.mockReturnValue({
            select: jest.fn().mockResolvedValue(user)
        });

        const next = jest.fn();

        await authMiddleware(socket, next);

        expect(socket.user).toEqual(user);
        expect(next).toHaveBeenCalledWith();
    });

    // 6. Personal room and disconnect
    test("should join personal room and handle disconnect", () => {
        const { socket, connectionHandler } = createHarness();

        socket.user = {
            _id: "user123",
            email: "test@example.com"
        };

        connectionHandler(socket);

        expect(socket.join).toHaveBeenCalledWith("user:user123");

        const disconnectHandler = socket.on.mock.calls.find(
            ([event]) => event === "disconnect"
        )[1];

        disconnectHandler();

        expect(console.log).toHaveBeenCalled();
    });

    // 7. Invalid ticket ID
    test("should reject an invalid ticket ID", async () => {
        const { socket, connectionHandler } = createHarness();

        socket.user = {
            _id: "user123",
            role: "customer"
        };

        connectionHandler(socket);

        const joinTicketHandler = socket.on.mock.calls.find(
            ([event]) => event === "join_ticket"
        )[1];

        await joinTicketHandler("invalid-ticket");

        expect(socket.emit).toHaveBeenCalledWith("socket_error", {
            message: "Invalid ticket ID"
        });

        expect(Ticket.findById).not.toHaveBeenCalled();
    });

    // 8. Ticket not found
    test("should reject when ticket does not exist", async () => {
        const { socket, connectionHandler } = createHarness();

        socket.user = {
            _id: "user123",
            role: "customer"
        };

        connectionHandler(socket);

        const ticketId = new mongoose.Types.ObjectId().toString();

        Ticket.findById.mockResolvedValue(null);

        const joinTicketHandler = socket.on.mock.calls.find(
            ([event]) => event === "join_ticket"
        )[1];

        await joinTicketHandler(ticketId);

        expect(socket.emit).toHaveBeenCalledWith("socket_error", {
            message: "Ticket not found"
        });
    });

    // 9. Unauthorized user
    test("should reject a user who cannot access the ticket", async () => {
        const { socket, connectionHandler } = createHarness();

        socket.user = {
            _id: new mongoose.Types.ObjectId(),
            role: "customer"
        };

        connectionHandler(socket);

        const ticketId = new mongoose.Types.ObjectId().toString();

        Ticket.findById.mockResolvedValue({
            customer: new mongoose.Types.ObjectId(),
            assignedAgent: null
        });

        const joinTicketHandler = socket.on.mock.calls.find(
            ([event]) => event === "join_ticket"
        )[1];

        await joinTicketHandler(ticketId);

        expect(socket.emit).toHaveBeenCalledWith("socket_error", {
            message: "You cannot access this ticket"
        });
    });

    // 10. Customer can access own ticket
    test("should allow a customer to join their own ticket room", async () => {
        const { socket, connectionHandler } = createHarness();

        const customerId = new mongoose.Types.ObjectId();

        socket.user = {
            _id: customerId,
            role: "customer",
            email: "customer@example.com"
        };

        connectionHandler(socket);

        const ticketId = new mongoose.Types.ObjectId().toString();

        Ticket.findById.mockResolvedValue({
            customer: customerId,
            assignedAgent: null
        });

        const joinTicketHandler = socket.on.mock.calls.find(
            ([event]) => event === "join_ticket"
        )[1];

        await joinTicketHandler(ticketId);

        expect(socket.join).toHaveBeenCalledWith(
            `ticket:${ticketId}`
        );

        expect(socket.emit).toHaveBeenCalledWith("ticket_joined", {
            success: true,
            message: "Joined ticket conversation",
            ticketId
        });
    });

    // 11. Admin can access any ticket
    test("should allow an admin to join a ticket room", async () => {
        const { socket, connectionHandler } = createHarness();

        socket.user = {
            _id: new mongoose.Types.ObjectId(),
            role: "admin",
            email: "admin@example.com"
        };

        connectionHandler(socket);

        const ticketId = new mongoose.Types.ObjectId().toString();

        Ticket.findById.mockResolvedValue({
            customer: new mongoose.Types.ObjectId(),
            assignedAgent: null
        });

        const joinTicketHandler = socket.on.mock.calls.find(
            ([event]) => event === "join_ticket"
        )[1];

        await joinTicketHandler(ticketId);

        expect(socket.join).toHaveBeenCalledWith(
            `ticket:${ticketId}`
        );

        expect(socket.emit).toHaveBeenCalledWith(
            "ticket_joined",
            expect.objectContaining({ success: true })
        );
    });

    // 12. Assigned agent can access ticket
    test("should allow an assigned agent to join a ticket room", async () => {
        const { socket, connectionHandler } = createHarness();

        const agentId = new mongoose.Types.ObjectId();

        socket.user = {
            _id: agentId,
            role: "agent",
            email: "agent@example.com"
        };

        connectionHandler(socket);

        const ticketId = new mongoose.Types.ObjectId().toString();

        Ticket.findById.mockResolvedValue({
            customer: new mongoose.Types.ObjectId(),
            assignedAgent: agentId
        });

        const joinTicketHandler = socket.on.mock.calls.find(
            ([event]) => event === "join_ticket"
        )[1];

        await joinTicketHandler(ticketId);

        expect(socket.join).toHaveBeenCalledWith(
            `ticket:${ticketId}`
        );

        expect(socket.emit).toHaveBeenCalledWith(
            "ticket_joined",
            expect.objectContaining({ success: true })
        );
    });

    // 13. Database error while finding ticket
    test("should handle ticket lookup errors", async () => {
        const { socket, connectionHandler } = createHarness();

        socket.user = {
            _id: new mongoose.Types.ObjectId(),
            role: "admin",
            email: "admin@example.com"
        };

        connectionHandler(socket);

        const ticketId = new mongoose.Types.ObjectId().toString();

        Ticket.findById.mockRejectedValue(
            new Error("Database error")
        );

        const joinTicketHandler = socket.on.mock.calls.find(
            ([event]) => event === "join_ticket"
        )[1];

        await joinTicketHandler(ticketId);

        expect(socket.emit).toHaveBeenCalledWith("socket_error", {
            message: "Unable to join ticket"
        });

        expect(console.error).toHaveBeenCalled();
    });

    // 14. Error while joining room
    test("should handle socket room joining errors", async () => {
        const { socket, connectionHandler } = createHarness();

        const customerId = new mongoose.Types.ObjectId();

        socket.user = {
            _id: customerId,
            role: "customer",
            email: "customer@example.com"
        };

        connectionHandler(socket);

        const ticketId = new mongoose.Types.ObjectId().toString();

        Ticket.findById.mockResolvedValue({
            customer: customerId,
            assignedAgent: null
        });

        socket.join.mockRejectedValue(
            new Error("Room join failed")
        );

        const joinTicketHandler = socket.on.mock.calls.find(
            ([event]) => event === "join_ticket"
        )[1];

        await joinTicketHandler(ticketId);

        expect(socket.emit).toHaveBeenCalledWith("socket_error", {
            message: "Unable to join ticket"
        });
    });

});