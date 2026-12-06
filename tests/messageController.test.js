
const mockMessageCreate = jest.fn();
const mockMessageFind = jest.fn();
const mockTicketFindById = jest.fn();
const mockCreateNotification = jest.fn();

jest.mock("../models/Message", () => ({
    create: mockMessageCreate,
    find: mockMessageFind
}));

jest.mock("../models/Ticket", () => ({
    findById: mockTicketFindById
}));

jest.mock("../services/notificationService", () => mockCreateNotification);

const {
    sendMessage,
    getMessages
} = require("../controllers/messageController");

const createResponse = () => {
    const res = {};

    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);

    return res;
};

const createTicket = (overrides = {}) => ({
    _id: "ticket-123",
    title: "Login issue",
    customer: "customer-123",
    assignedAgent: "agent-123",
    status: "open",
    ...overrides
});

const createRequest = (role = "customer", userId = "customer-123") => {
    const socket = {
        emit: jest.fn()
    };

    return {
        params: { ticketId: "ticket-123" },
        body: { message: "I need help" },
        user: {
            _id: userId,
            role
        },
        app: {
            get: jest.fn().mockReturnValue({
                to: jest.fn().mockReturnValue(socket)
            })
        },
        socket
    };
};

describe("Message Controller Unit Tests", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    // SEND MESSAGE

    test("Should return 404 when ticket does not exist", async () => {
        mockTicketFindById.mockResolvedValue(null);

        const req = createRequest();
        const res = createResponse();

        await sendMessage(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
        expect(mockMessageCreate).not.toHaveBeenCalled();
    });

    test("Should reject a user who cannot access the ticket", async () => {
        mockTicketFindById.mockResolvedValue(createTicket());

        const req = createRequest("customer", "another-customer");
        const res = createResponse();

        await sendMessage(req, res);

        expect(res.status).toHaveBeenCalledWith(403);
        expect(mockMessageCreate).not.toHaveBeenCalled();
    });

    test("Should reject messages on a closed ticket", async () => {
        mockTicketFindById.mockResolvedValue(
            createTicket({ status: "closed" })
        );

        const req = createRequest();
        const res = createResponse();

        await sendMessage(req, res);

        expect(res.status).toHaveBeenCalledWith(409);
        expect(mockMessageCreate).not.toHaveBeenCalled();
    });

    test("Should allow an admin to send a message", async () => {
        mockTicketFindById.mockResolvedValue(createTicket());

        const newMessage = {
            _id: "message-123",
            message: "Admin reply",
            populate: jest.fn().mockResolvedValue()
        };

        mockMessageCreate.mockResolvedValue(newMessage);

        const req = createRequest("admin", "admin-123");
        req.body.message = "Admin reply";

        const res = createResponse();

        await sendMessage(req, res);

        expect(mockMessageCreate).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(201);
    });

    test("Should allow the ticket customer to send a message", async () => {
        mockTicketFindById.mockResolvedValue(createTicket());

        const newMessage = {
            _id: "message-124",
            message: "Customer reply",
            populate: jest.fn().mockResolvedValue()
        };

        mockMessageCreate.mockResolvedValue(newMessage);

        const req = createRequest("customer", "customer-123");
        const res = createResponse();

        await sendMessage(req, res);

        expect(mockMessageCreate).toHaveBeenCalledWith({
            ticket: "ticket-123",
            sender: "customer-123",
            message: "I need help"
        });

        expect(newMessage.populate).toHaveBeenCalledWith(
            "sender",
            "name email role"
        );

        expect(res.status).toHaveBeenCalledWith(201);
    });

    test("Should allow the assigned agent to send a message", async () => {
        mockTicketFindById.mockResolvedValue(createTicket());

        const newMessage = {
            _id: "message-125",
            populate: jest.fn().mockResolvedValue()
        };

        mockMessageCreate.mockResolvedValue(newMessage);

        const req = createRequest("agent", "agent-123");
        const res = createResponse();

        await sendMessage(req, res);

        expect(mockMessageCreate).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(201);
    });

    test("Should emit a real-time message event", async () => {
        mockTicketFindById.mockResolvedValue(createTicket());

        const newMessage = {
            _id: "message-126",
            populate: jest.fn().mockResolvedValue()
        };

        mockMessageCreate.mockResolvedValue(newMessage);

        const req = createRequest("customer");
        const res = createResponse();

        await sendMessage(req, res);

        expect(req.app.get).toHaveBeenCalledWith("io");

        expect(req.app.get("io").to).toHaveBeenCalledWith(
            "ticket:ticket-123"
        );

        expect(req.socket.emit).toHaveBeenCalledWith(
            "new_message",
            newMessage
        );
    });

    test("Should notify the assigned agent when customer sends a message", async () => {
        mockTicketFindById.mockResolvedValue(createTicket());

        mockMessageCreate.mockResolvedValue({
            populate: jest.fn().mockResolvedValue()
        });

        const req = createRequest("customer");
        const res = createResponse();

        await sendMessage(req, res);

        expect(mockCreateNotification).toHaveBeenCalledWith(
            expect.objectContaining({
                recipient: "agent-123",
                sender: "customer-123",
                ticket: "ticket-123",
                type: "new_message"
            })
        );
    });

    test("Should notify the customer when agent sends a message", async () => {
        mockTicketFindById.mockResolvedValue(createTicket());

        mockMessageCreate.mockResolvedValue({
            populate: jest.fn().mockResolvedValue()
        });

        const req = createRequest("agent", "agent-123");
        const res = createResponse();

        await sendMessage(req, res);

        expect(mockCreateNotification).toHaveBeenCalledWith(
            expect.objectContaining({
                recipient: "customer-123",
                sender: "agent-123",
                type: "new_message"
            })
        );
    });

    test("Should handle message creation errors", async () => {
        mockTicketFindById.mockResolvedValue(createTicket());

        mockMessageCreate.mockRejectedValue(
            new Error("Database error")
        );

        const req = createRequest();
        const res = createResponse();

        await sendMessage(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
    });

    // GET MESSAGES

    test("Should return 404 when conversation ticket does not exist", async () => {
        mockTicketFindById.mockResolvedValue(null);

        const req = createRequest();
        const res = createResponse();

        await getMessages(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
        expect(mockMessageFind).not.toHaveBeenCalled();
    });

    test("Should reject unauthorized conversation access", async () => {
        mockTicketFindById.mockResolvedValue(createTicket());

        const req = createRequest("customer", "another-customer");
        const res = createResponse();

        await getMessages(req, res);

        expect(res.status).toHaveBeenCalledWith(403);
        expect(mockMessageFind).not.toHaveBeenCalled();
    });

    test("Should return ticket messages successfully", async () => {
        mockTicketFindById.mockResolvedValue(createTicket());

        const messages = [
            { message: "Hello" },
            { message: "How can I help?" }
        ];

        const sort = jest.fn().mockResolvedValue(messages);
        const populate = jest.fn().mockReturnValue({ sort });

        mockMessageFind.mockReturnValue({ populate });

        const req = createRequest();
        const res = createResponse();

        await getMessages(req, res);

        expect(mockMessageFind).toHaveBeenCalledWith({
            ticket: "ticket-123"
        });

        expect(populate).toHaveBeenCalledWith(
            "sender",
            "name email role"
        );

        expect(sort).toHaveBeenCalledWith({ createdAt: 1 });

        expect(res.status).toHaveBeenCalledWith(200);

        expect(res.json).toHaveBeenCalledWith({
            success: true,
            count: 2,
            messages
        });
    });

    test("Should handle conversation retrieval errors", async () => {
        mockTicketFindById.mockRejectedValue(
            new Error("Database unavailable")
        );

        const req = createRequest();
        const res = createResponse();

        await getMessages(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
    });
});
