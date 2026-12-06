const Ticket = require("../models/Ticket");
const User = require("../models/User");
const createNotification = require("../services/notificationService");

const {
    createTicket,
    getMyTickets,
    assignTicket,
    getAssignedTickets,
    updateTicketStatus,
    getTicketById
} = require("../controllers/ticketController");

jest.mock("../models/Ticket", () => ({
    create: jest.fn(),
    find: jest.fn(),
    countDocuments: jest.fn(),
    findById: jest.fn(),
    findOne: jest.fn()
}));

jest.mock("../models/User", () => ({
    findOne: jest.fn()
}));

jest.mock("../services/notificationService", () =>
    jest.fn().mockResolvedValue({})
);

const createResponse = () => {
    const res = {};

    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);

    return res;
};

const createRequest = (overrides = {}) => ({
    body: {},
    params: {},
    query: {},
    user: {
        _id: "user123",
        role: "customer"
    },
    app: {
        get: jest.fn().mockReturnValue({
            to: jest.fn().mockReturnValue({
                emit: jest.fn()
            })
        })
    },
    ...overrides
});

const createQueryChain = (result) => {
    const query = {};

    query.select = jest.fn().mockReturnValue(query);
    query.populate = jest.fn().mockReturnValue(query);
    query.sort = jest.fn().mockReturnValue(query);
    query.skip = jest.fn().mockReturnValue(query);
    query.limit = jest.fn().mockReturnValue(query);
    query.lean = jest.fn().mockResolvedValue(result);

    return query;
};

describe("Ticket Controller Unit Tests", () => {

    beforeEach(() => {
        jest.clearAllMocks();
        jest.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    // CREATE TICKET

    test("Should create a ticket successfully", async () => {
        const ticket = {
            _id: "ticket123",
            title: "Login problem"
        };

        Ticket.create.mockResolvedValue(ticket);

        const req = createRequest({
            body: {
                title: "Login problem",
                description: "Unable to login into dashboard",
                priority: "high"
            }
        });

        const res = createResponse();

        await createTicket(req, res);

        expect(Ticket.create).toHaveBeenCalledWith({
            title: "Login problem",
            description: "Unable to login into dashboard",
            customer: "user123",
            priority: "high"
        });

        expect(res.status).toHaveBeenCalledWith(201);
    });

    test("Should use medium priority by default", async () => {
        Ticket.create.mockResolvedValue({ _id: "ticket123" });

        const req = createRequest({
            body: {
                title: "Default priority",
                description: "Testing default priority"
            }
        });

        const res = createResponse();

        await createTicket(req, res);

        expect(Ticket.create).toHaveBeenCalledWith(
            expect.objectContaining({
                priority: "medium"
            })
        );
    });

    test("Should handle ticket creation errors", async () => {
        Ticket.create.mockRejectedValue(
            new Error("Database unavailable")
        );

        const req = createRequest();
        const res = createResponse();

        await createTicket(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
    });

    // GET CUSTOMER TICKETS

    test("Should retrieve customer tickets with pagination", async () => {
        const tickets = [{ _id: "ticket123" }];

        Ticket.find.mockReturnValue(createQueryChain(tickets));
        Ticket.countDocuments.mockResolvedValue(15);

        const req = createRequest({
            query: { page: "2" }
        });

        const res = createResponse();

        await getMyTickets(req, res);

        expect(Ticket.find).toHaveBeenCalledWith({
            customer: "user123"
        });

        expect(res.status).toHaveBeenCalledWith(200);

        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({
                currentPage: 2,
                totalTickets: 15,
                totalPages: 2,
                hasNextPage: false,
                hasPrevPage: true
            })
        );
    });

    test("Should normalize invalid customer pagination page", async () => {
        Ticket.find.mockReturnValue(createQueryChain([]));
        Ticket.countDocuments.mockResolvedValue(0);

        const req = createRequest({
            query: { page: "invalid" }
        });

        const res = createResponse();

        await getMyTickets(req, res);

        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({
                currentPage: 1,
                hasNextPage: false,
                hasPrevPage: false
            })
        );
    });

    test("Should handle customer ticket retrieval errors", async () => {
        Ticket.find.mockImplementation(() => {
            throw new Error("Database error");
        });

        const req = createRequest();
        const res = createResponse();

        await getMyTickets(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
    });

    // ASSIGN TICKET

    test("Should reject assignment to an invalid agent", async () => {
        User.findOne.mockReturnValue({
            select: jest.fn().mockResolvedValue(null)
        });

        const req = createRequest({
            body: { agentId: "agent123" },
            params: { ticketId: "ticket123" },
            user: { _id: "admin123", role: "admin" }
        });

        const res = createResponse();

        await assignTicket(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(Ticket.findById).not.toHaveBeenCalled();
    });

    test("Should return 404 when assigning a missing ticket", async () => {
        User.findOne.mockReturnValue({
            select: jest.fn().mockResolvedValue({
                _id: "agent123"
            })
        });

        Ticket.findById.mockResolvedValue(null);

        const req = createRequest({
            body: { agentId: "agent123" },
            params: { ticketId: "ticket123" },
            user: { _id: "admin123", role: "admin" }
        });

        const res = createResponse();

        await assignTicket(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
    });

    test("Should assign ticket and send notification", async () => {
        const ticket = {
            _id: "ticket123",
            title: "Login issue",
            assignedAgent: null,
            save: jest.fn().mockResolvedValue(true),
            populate: jest.fn().mockResolvedValue(undefined)
        };

        const agent = { _id: "agent123" };

        User.findOne.mockReturnValue({
            select: jest.fn().mockResolvedValue(agent)
        });

        Ticket.findById.mockResolvedValue(ticket);

        const req = createRequest({
            body: { agentId: "agent123" },
            params: { ticketId: "ticket123" },
            user: { _id: "admin123", role: "admin" }
        });

        const res = createResponse();

        await assignTicket(req, res);

        expect(ticket.save).toHaveBeenCalled();
        expect(createNotification).toHaveBeenCalledWith(
            expect.objectContaining({
                recipient: "agent123",
                type: "ticket_assigned"
            })
        );

        expect(res.status).toHaveBeenCalledWith(200);
    });

    test("Should handle ticket assignment errors", async () => {
        User.findOne.mockReturnValue({
            select: jest.fn().mockRejectedValue(
                new Error("Database error")
            )
        });

        const req = createRequest({
            body: { agentId: "agent123" },
            params: { ticketId: "ticket123" }
        });

        const res = createResponse();

        await assignTicket(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
    });

    // GET ASSIGNED TICKETS

    test("Should retrieve assigned tickets", async () => {
        Ticket.find.mockReturnValue(
            createQueryChain([{ _id: "ticket123" }])
        );

        Ticket.countDocuments.mockResolvedValue(12);

        const req = createRequest({
            query: { page: "2" },
            user: { _id: "agent123", role: "agent" }
        });

        const res = createResponse();

        await getAssignedTickets(req, res);

        expect(Ticket.find).toHaveBeenCalledWith({
            assignedAgent: "agent123"
        });

        expect(res.status).toHaveBeenCalledWith(200);
    });

    test("Should handle assigned ticket retrieval errors", async () => {
        Ticket.find.mockImplementation(() => {
            throw new Error("Database error");
        });

        const req = createRequest({
            user: { _id: "agent123", role: "agent" }
        });

        const res = createResponse();

        await getAssignedTickets(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
    });

    // UPDATE TICKET STATUS

    test("Should return 404 when ticket is not assigned to agent", async () => {
        Ticket.findOne.mockResolvedValue(null);

        const req = createRequest({
            body: { status: "in-progress" },
            params: { ticketId: "ticket123" },
            user: { _id: "agent123", role: "agent" }
        });

        const res = createResponse();

        await updateTicketStatus(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
    });

    test("Should reject updates to closed tickets", async () => {
        Ticket.findOne.mockResolvedValue({
            status: "closed"
        });

        const req = createRequest({
            body: { status: "in-progress" },
            params: { ticketId: "ticket123" },
            user: { _id: "agent123", role: "agent" }
        });

        const res = createResponse();

        await updateTicketStatus(req, res);

        expect(res.status).toHaveBeenCalledWith(409);
        expect(createNotification).not.toHaveBeenCalled();
    });

    test("Should update ticket status successfully", async () => {
        const ticket = {
            _id: "ticket123",
            customer: "customer123",
            status: "open",
            save: jest.fn().mockResolvedValue(true),
            populate: jest.fn().mockResolvedValue(undefined)
        };

        Ticket.findOne.mockResolvedValue(ticket);

        const req = createRequest({
            body: { status: "in-progress" },
            params: { ticketId: "ticket123" },
            user: { _id: "agent123", role: "agent" }
        });

        const res = createResponse();

        await updateTicketStatus(req, res);

        expect(ticket.status).toBe("in-progress");
        expect(ticket.save).toHaveBeenCalled();

        expect(createNotification).toHaveBeenCalledWith(
            expect.objectContaining({
                recipient: "customer123",
                type: "status_changed"
            })
        );

        expect(res.status).toHaveBeenCalledWith(200);
    });

    test("Should handle ticket status update errors", async () => {
        Ticket.findOne.mockRejectedValue(
            new Error("Database error")
        );

        const req = createRequest({
            body: { status: "in-progress" },
            params: { ticketId: "ticket123" }
        });

        const res = createResponse();

        await updateTicketStatus(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
    });

    // GET SINGLE TICKET

    test("Should find tickets using customer ownership filter", async () => {
        const query = {
            populate: jest.fn().mockReturnThis()
        };

        query.populate.mockReturnValueOnce(query);
        query.populate.mockResolvedValueOnce({
            _id: "ticket123"
        });

        Ticket.findOne.mockReturnValue(query);

        const req = createRequest({
            params: { ticketId: "ticket123" },
            user: { _id: "customer123", role: "customer" }
        });

        const res = createResponse();

        await getTicketById(req, res);

        expect(Ticket.findOne).toHaveBeenCalledWith({
            _id: "ticket123",
            customer: "customer123"
        });

        expect(res.status).toHaveBeenCalledWith(200);
    });

    test("Should find tickets using agent assignment filter", async () => {
        const query = {
            populate: jest.fn().mockReturnThis()
        };

        query.populate.mockReturnValueOnce(query);
        query.populate.mockResolvedValueOnce({
            _id: "ticket123"
        });

        Ticket.findOne.mockReturnValue(query);

        const req = createRequest({
            params: { ticketId: "ticket123" },
            user: { _id: "agent123", role: "agent" }
        });

        const res = createResponse();

        await getTicketById(req, res);

        expect(Ticket.findOne).toHaveBeenCalledWith({
            _id: "ticket123",
            assignedAgent: "agent123"
        });

        expect(res.status).toHaveBeenCalledWith(200);
    });

    test("Should allow admin to find any ticket", async () => {
        const query = {
            populate: jest.fn().mockReturnThis()
        };

        query.populate.mockReturnValueOnce(query);
        query.populate.mockResolvedValueOnce({
            _id: "ticket123"
        });

        Ticket.findOne.mockReturnValue(query);

        const req = createRequest({
            params: { ticketId: "ticket123" },
            user: { _id: "admin123", role: "admin" }
        });

        const res = createResponse();

        await getTicketById(req, res);

        expect(Ticket.findOne).toHaveBeenCalledWith({
            _id: "ticket123"
        });

        expect(res.status).toHaveBeenCalledWith(200);
    });

    test("Should return 404 when ticket does not exist", async () => {
        const query = {
            populate: jest.fn().mockReturnThis()
        };

        query.populate.mockReturnValueOnce(query);
        query.populate.mockResolvedValueOnce(null);

        Ticket.findOne.mockReturnValue(query);

        const req = createRequest({
            params: { ticketId: "missing" }
        });

        const res = createResponse();

        await getTicketById(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
    });

    test("Should handle get ticket errors", async () => {
        Ticket.findOne.mockImplementation(() => {
            throw new Error("Database error");
        });

        const req = createRequest({
            params: { ticketId: "ticket123" }
        });

        const res = createResponse();

        await getTicketById(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
    });

});