
const mockAdd = jest.fn();

jest.mock("../queues/notificationQueue", () => ({
    add: (...args) => mockAdd(...args)
}));

const createNotification = require("../services/notificationService");

describe("Notification Service Tests", () => {

    beforeEach(() => {
        mockAdd.mockReset();
        jest.spyOn(console, "log").mockImplementation(() => {});
        jest.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    // 1. Successfully add notification job
    test("Should add a notification job to the queue", async () => {
        const fakeJob = { id: "job-101" };

        mockAdd.mockResolvedValue(fakeJob);

        const result = await createNotification({
            recipient: "recipient123",
            sender: "sender123",
            ticket: "ticket123",
            type: "ticket_assigned",
            message: "Your ticket has been assigned"
        });

        expect(mockAdd).toHaveBeenCalledWith(
    "create-notification",
    {
        recipient: "recipient123",
        sender: "sender123",
        ticket: "ticket123",
        type: "ticket_assigned",
        message: "Your ticket has been assigned"
    },
    {
        attempts: 5,
        backoff: {
            type: "exponential",
            delay: 2000
        }
    }
);
        expect(result).toBe(fakeJob);
    });

    // 2. Handle null sender and ticket
    test("Should support null sender and ticket", async () => {
        mockAdd.mockResolvedValue({ id: "job-102" });

        await createNotification({
            recipient: "recipient123",
            type: "status_changed",
            message: "Your ticket status changed"
        });

        expect(mockAdd).toHaveBeenCalledWith(
    "create-notification",
    {
        recipient: "recipient123",
        sender: null,
        ticket: null,
        type: "status_changed",
        message: "Your ticket status changed"
    },
    {
        attempts: 5,
        backoff: {
            type: "exponential",
            delay: 2000
        }
    }
);
    });

    // 3. Propagate queue failure
    test("Should throw an error when queue insertion fails", async () => {
        const queueError = new Error("Redis connection failed");

        mockAdd.mockRejectedValue(queueError);

        await expect(
            createNotification({
                recipient: "recipient123",
                type: "ticket_assigned",
                message: "Ticket assigned"
            })
        ).rejects.toThrow("Redis connection failed");

        expect(console.error).toHaveBeenCalled();
    });

    // 4. Convert ObjectIds to strings
    test("Should convert ObjectIds into strings", async () => {
        const recipient = {
            toString: () => "recipient-object-id"
        };

        const sender = {
            toString: () => "sender-object-id"
        };

        const ticket = {
            toString: () => "ticket-object-id"
        };

        mockAdd.mockResolvedValue({ id: "job-103" });

        await createNotification({
            recipient,
            sender,
            ticket,
            type: "new_message",
            message: "New message received"
        });

        const queuedData = mockAdd.mock.calls[0][1];

        expect(queuedData.recipient).toBe("recipient-object-id");
        expect(queuedData.sender).toBe("sender-object-id");
        expect(queuedData.ticket).toBe("ticket-object-id");
    });

    // 5. Return the original BullMQ job
    test("Should return the job received from BullMQ", async () => {
        const fakeJob = {
            id: "job-104",
            name: "create-notification"
        };

        mockAdd.mockResolvedValue(fakeJob);

        const result = await createNotification({
            recipient: "recipient123",
            type: "new_message",
            message: "You received a new message"
        });

        expect(result).toEqual(fakeJob);
    });

});
