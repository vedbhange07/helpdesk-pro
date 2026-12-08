
require("dotenv").config();

const request = require("supertest");
const mongoose = require("mongoose");

const app = require("../app");
const redisConnection = require("../config/redis");
const notificationQueue = require("../queues/notificationQueue");
const User = require("../models/User");
const Notification = require("../models/Notification");
const generateToken = require("../utils/generateToken");

jest.setTimeout(30000);

let recipient;
let anotherUser;
let recipientToken;
let anotherUserToken;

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
    await Notification.init();
});

beforeEach(async () => {
    recipient = await User.create({
        name: "Notification Recipient",
        email: "notificationrecipient@test.com",
        password: "Password123",
        role: "customer"
    });

    anotherUser = await User.create({
        name: "Another Notification User",
        email: "anothernotification@test.com",
        password: "Password123",
        role: "customer"
    });

    recipientToken = generateToken(recipient._id);
    anotherUserToken = generateToken(anotherUser._id);
});

afterEach(async () => {
    await Notification.deleteMany({
        recipient: {
            $in: [recipient?._id, anotherUser?._id].filter(Boolean)
        }
    });

    await User.deleteMany({
        email: {
            $in: [
                "notificationrecipient@test.com",
                "anothernotification@test.com"
            ]
        }
    });
});

afterAll(async () => {
    await notificationQueue.close();
    await mongoose.disconnect();
    redisConnection.disconnect();
});
describe("Notification API Tests", () => {

    // 1. Reject requests without authentication
    test("Should reject notification access without token", async () => {
        const res = await request(app)
            .get("/api/notifications");

        expect(res.statusCode).toBe(401);
        expect(res.body.success).toBe(false);
    });

    // 2. Return notifications belonging to logged-in user
    test("Should return only my notifications", async () => {
        await Notification.create({
            recipient: recipient._id,
            type: "ticket_assigned",
            message: "Your ticket has been assigned"
        });

        await Notification.create({
            recipient: anotherUser._id,
            type: "status_changed",
            message: "Your ticket status has changed"
        });

        const res = await request(app)
            .get("/api/notifications")
            .set("Authorization", `Bearer ${recipientToken}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.count).toBe(1);
        expect(res.body.unreadCount).toBe(1);
        expect(res.body.notifications[0].message)
            .toBe("Your ticket has been assigned");
    });

    // 3. Mark one notification as read
    test("Should mark my notification as read", async () => {
        const notification = await Notification.create({
            recipient: recipient._id,
            type: "ticket_assigned",
            message: "Ticket assigned to you"
        });

        const res = await request(app)
            .patch(`/api/notifications/${notification._id}/read`)
            .set("Authorization", `Bearer ${recipientToken}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.notification.isRead).toBe(true);

        const updated = await Notification.findById(notification._id);

        expect(updated.isRead).toBe(true);
    });

    // 4. Prevent users from marking another user's notification as read
    test("Should not allow marking another user's notification as read", async () => {
        const notification = await Notification.create({
            recipient: anotherUser._id,
            type: "status_changed",
            message: "Ticket status updated"
        });

        const res = await request(app)
            .patch(`/api/notifications/${notification._id}/read`)
            .set("Authorization", `Bearer ${recipientToken}`);

        expect(res.statusCode).toBe(404);

        const unchanged = await Notification.findById(notification._id);

        expect(unchanged.isRead).toBe(false);
    });

    // 5. Reject invalid notification ID
    test("Should reject an invalid notification ID", async () => {
        const res = await request(app)
            .patch("/api/notifications/invalid-id/read")
            .set("Authorization", `Bearer ${recipientToken}`);

        expect(res.statusCode).toBe(400);
        expect(res.body.success).toBe(false);
    });

    // 6. Return 404 for a notification that does not exist
    test("Should return 404 for a non-existent notification", async () => {
        const fakeId = new mongoose.Types.ObjectId();

        const res = await request(app)
            .patch(`/api/notifications/${fakeId}/read`)
            .set("Authorization", `Bearer ${recipientToken}`);

        expect(res.statusCode).toBe(404);
    });

    // 7. Mark all my notifications as read
    test("Should mark all my notifications as read", async () => {
        await Notification.create([
            {
                recipient: recipient._id,
                type: "ticket_assigned",
                message: "First ticket assigned"
            },
            {
                recipient: recipient._id,
                type: "status_changed",
                message: "Second ticket updated"
            },
            {
                recipient: anotherUser._id,
                type: "ticket_assigned",
                message: "Another user's notification"
            }
        ]);

        const res = await request(app)
            .patch("/api/notifications/read-all")
            .set("Authorization", `Bearer ${recipientToken}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.modifiedCount).toBe(2);

        const myNotifications = await Notification.find({
            recipient: recipient._id
        });

        expect(myNotifications.every(n => n.isRead)).toBe(true);

        const otherNotification = await Notification.findOne({
            recipient: anotherUser._id
        });

        expect(otherNotification.isRead).toBe(false);
    });

    // 8. Return zero unread notifications when all are read
    test("Should return zero unread count after marking all as read", async () => {
        await Notification.create({
            recipient: recipient._id,
            type: "ticket_assigned",
            message: "Ticket assigned"
        });

        await request(app)
            .patch("/api/notifications/read-all")
            .set("Authorization", `Bearer ${recipientToken}`);

        const res = await request(app)
            .get("/api/notifications")
            .set("Authorization", `Bearer ${recipientToken}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.unreadCount).toBe(0);
    });

    // 9. Return an empty list for a user without notifications
    test("Should return an empty notification list", async () => {
        const res = await request(app)
            .get("/api/notifications")
            .set("Authorization", `Bearer ${recipientToken}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.count).toBe(0);
        expect(res.body.unreadCount).toBe(0);
        expect(res.body.notifications).toEqual([]);
    });

});
