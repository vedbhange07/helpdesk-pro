jest.mock("../models/Notification", () => ({
    find: jest.fn(),
    countDocuments: jest.fn(),
    findOneAndUpdate: jest.fn(),
    updateMany: jest.fn()
}));

const Notification = require("../models/Notification");
const {
    getMyNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead
} = require("../controllers/notificationController");

const createResponse = () => {
    const res = {};

    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);

    return res;
};

const createNotificationQuery = (notifications) => {
    const query = {};

    query.select = jest.fn().mockReturnValue(query);
    query.populate = jest.fn().mockReturnValue(query);
    query.sort = jest.fn().mockReturnValue(query);
    query.skip = jest.fn().mockReturnValue(query);
    query.limit = jest.fn().mockReturnValue(query);
    query.lean = jest.fn().mockResolvedValue(notifications);

    return query;
};

describe("Notification Controller Tests", () => {

    beforeEach(() => {
        jest.clearAllMocks();
    });

    // GET MY NOTIFICATIONS

    test("should fetch notifications with pagination", async () => {
        const notifications = [
            { message: "Ticket assigned", isRead: false },
            { message: "New reply", isRead: true }
        ];

        Notification.find.mockReturnValue(
            createNotificationQuery(notifications)
        );

        Notification.countDocuments
            .mockResolvedValueOnce(1)
            .mockResolvedValueOnce(25);

        const req = {
            query: { page: "2" },
            user: { _id: "user123" }
        };

        const res = createResponse();

        await getMyNotifications(req, res);

        expect(Notification.find).toHaveBeenCalledWith({
            recipient: "user123"
        });

        expect(Notification.countDocuments).toHaveBeenNthCalledWith(
            1,
            { recipient: "user123", isRead: false }
        );

        expect(Notification.countDocuments).toHaveBeenNthCalledWith(
            2,
            { recipient: "user123" }
        );

        expect(res.status).toHaveBeenCalledWith(200);

        expect(res.json).toHaveBeenCalledWith({
            success: true,
            count: 2,
            unreadCount: 1,
            totalNotifications: 25,
            currentPage: 2,
            totalPages: 3,
            hasNextPage: true,
            hasPrevPage: true,
            notifications
        });
    });

    test("should default to page 1 when page is invalid", async () => {
        const notifications = [{ message: "Test notification" }];

        const query = createNotificationQuery(notifications);

        Notification.find.mockReturnValue(query);

        Notification.countDocuments
            .mockResolvedValueOnce(0)
            .mockResolvedValueOnce(5);

        const req = {
            query: { page: "invalid" },
            user: { _id: "user123" }
        };

        const res = createResponse();

        await getMyNotifications(req, res);

        expect(query.skip).toHaveBeenCalledWith(0);
        expect(query.limit).toHaveBeenCalledWith(10);

        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({
                currentPage: 1,
                totalPages: 1,
                hasNextPage: false,
                hasPrevPage: false
            })
        );
    });

    test("should return 500 when fetching notifications fails", async () => {
        Notification.find.mockImplementation(() => {
            throw new Error("Database error");
        });

        const req = {
            query: {},
            user: { _id: "user123" }
        };

        const res = createResponse();

        await getMyNotifications(req, res);

        expect(res.status).toHaveBeenCalledWith(500);

        expect(res.json).toHaveBeenCalledWith({
            success: false,
            message: "Internal server error"
        });
    });

    // MARK ONE NOTIFICATION AS READ

    test("should mark one notification as read", async () => {
        const notification = {
            _id: "notification123",
            isRead: true
        };

        Notification.findOneAndUpdate.mockResolvedValue(notification);

        const req = {
            params: { notificationId: "notification123" },
            user: { _id: "user123" }
        };

        const res = createResponse();

        await markNotificationAsRead(req, res);

        expect(Notification.findOneAndUpdate).toHaveBeenCalledWith(
            {
                _id: "notification123",
                recipient: "user123"
            },
            {
                $set: { isRead: true }
            },
            {
                new: true,
                runValidators: true
            }
        );

        expect(res.status).toHaveBeenCalledWith(200);

        expect(res.json).toHaveBeenCalledWith({
            success: true,
            message: "Notification marked as read",
            notification
        });
    });

    test("should return 404 when notification is not found", async () => {
        Notification.findOneAndUpdate.mockResolvedValue(null);

        const req = {
            params: { notificationId: "missing123" },
            user: { _id: "user123" }
        };

        const res = createResponse();

        await markNotificationAsRead(req, res);

        expect(res.status).toHaveBeenCalledWith(404);

        expect(res.json).toHaveBeenCalledWith({
            success: false,
            message: "Notification not found"
        });
    });

    test("should return 500 when marking notification fails", async () => {
        Notification.findOneAndUpdate.mockRejectedValue(
            new Error("Database error")
        );

        const req = {
            params: { notificationId: "notification123" },
            user: { _id: "user123" }
        };

        const res = createResponse();

        await markNotificationAsRead(req, res);

        expect(res.status).toHaveBeenCalledWith(500);

        expect(res.json).toHaveBeenCalledWith({
            success: false,
            message: "Internal server error"
        });
    });

    // MARK ALL NOTIFICATIONS AS READ

    test("should mark all unread notifications as read", async () => {
        Notification.updateMany.mockResolvedValue({
            modifiedCount: 5
        });

        const req = {
            user: { _id: "user123" }
        };

        const res = createResponse();

        await markAllNotificationsAsRead(req, res);

        expect(Notification.updateMany).toHaveBeenCalledWith(
            {
                recipient: "user123",
                isRead: false
            },
            {
                $set: { isRead: true }
            }
        );

        expect(res.status).toHaveBeenCalledWith(200);

        expect(res.json).toHaveBeenCalledWith({
            success: true,
            message: "All notifications marked as read",
            modifiedCount: 5
        });
    });

    test("should return 500 when marking all notifications fails", async () => {
        Notification.updateMany.mockRejectedValue(
            new Error("Database error")
        );

        const req = {
            user: { _id: "user123" }
        };

        const res = createResponse();

        await markAllNotificationsAsRead(req, res);

        expect(res.status).toHaveBeenCalledWith(500);

        expect(res.json).toHaveBeenCalledWith({
            success: false,
            message: "Internal server error"
        });
    });

});