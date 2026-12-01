
require("dotenv").config();

const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../app");

const User = require("../models/User");
const Ticket = require("../models/Ticket");
const generateToken = require("../utils/generateToken");

jest.setTimeout(30000);

let customer;
let anotherCustomer;
let agent;
let admin;

let customerToken;
let anotherCustomerToken;
let agentToken;
let adminToken;

const createTestUser = async (role, email) => {
    const user = await User.create({
        name: `${role} Test User`,
        email,
        password: "TestPassword123",
        role
    });

    return user;
};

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
    await Ticket.init();

    customer = await createTestUser(
        "customer",
        "ticketcustomer@test.com"
    );

    anotherCustomer = await createTestUser(
        "customer",
        "anothercustomer@test.com"
    );

    agent = await createTestUser(
        "agent",
        "ticketagent@test.com"
    );

    admin = await createTestUser(
        "admin",
        "ticketadmin@test.com"
    );

    customerToken = generateToken(customer._id);
    anotherCustomerToken = generateToken(anotherCustomer._id);
    agentToken = generateToken(agent._id);
    adminToken = generateToken(admin._id);
});

afterEach(async () => {
    if (mongoose.connection.readyState === 1) {
        await Ticket.deleteMany({});
    }
});

afterAll(async () => {
    if (mongoose.connection.readyState === 1) {
        await Ticket.deleteMany({});
        await User.deleteMany({
            email: {
                $in: [
                    "ticketcustomer@test.com",
                    "anothercustomer@test.com",
                    "ticketagent@test.com",
                    "ticketadmin@test.com"
                ]
            }
        });

        await mongoose.disconnect();
    }
});

describe("Ticket API Tests", () => {

    // 1. Create ticket successfully
    test("Customer should create a ticket successfully", async () => {
        const res = await request(app)
            .post("/api/tickets")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                title: "Unable to access dashboard",
                description: "The dashboard is not loading after login."
            });

        expect(res.statusCode).toBe(201);
        expect(res.body.success).toBe(true);
        expect(res.body.ticket).toBeDefined();
        expect(res.body.ticket.title).toBe("Unable to access dashboard");
        expect(res.body.ticket.customer).toBe(customer._id.toString());
    });

    // 2. Check default ticket fields
    test("New ticket should have default priority and status", async () => {
        const res = await request(app)
            .post("/api/tickets")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                title: "Default ticket priority test",
                description: "Testing the default ticket priority and status."
            });

        expect(res.statusCode).toBe(201);
        expect(res.body.ticket.priority).toBe("medium");
        expect(res.body.ticket.status).toBe("open");
    });

    // 3. Reject missing title
    test("Should reject ticket with missing title", async () => {
        const res = await request(app)
            .post("/api/tickets")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                description: "This ticket has no title provided."
            });

        expect(res.statusCode).toBe(400);
        expect(res.body.success).toBe(false);
        expect(res.body.errors).toBeDefined();
    });

    // 4. Reject short description
    test("Should reject description shorter than 10 characters", async () => {
        const res = await request(app)
            .post("/api/tickets")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                title: "Short description test",
                description: "Too short"
            });

        expect(res.statusCode).toBe(400);
        expect(res.body.success).toBe(false);
    });

    // 5. Reject invalid priority
    test("Should reject invalid ticket priority", async () => {
        const res = await request(app)
            .post("/api/tickets")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                title: "Invalid priority test",
                description: "Testing invalid priority validation.",
                priority: "super-critical"
            });

        expect(res.statusCode).toBe(400);
        expect(res.body.success).toBe(false);
    });

    // 6. Reject unauthenticated ticket creation
    test("Should reject ticket creation without token", async () => {
        const res = await request(app)
            .post("/api/tickets")
            .send({
                title: "Unauthorized ticket",
                description: "Testing unauthorized ticket creation."
            });

        expect(res.statusCode).toBe(401);
    });

    // 7. Customer retrieves their tickets
    test("Customer should retrieve their own tickets", async () => {
        await Ticket.create({
            title: "Customer owned ticket",
            description: "Ticket belonging to the logged in customer.",
            customer: customer._id
        });

        const res = await request(app)
            .get("/api/tickets/my-tickets")
            .set("Authorization", `Bearer ${customerToken}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.count).toBe(1);
        expect(res.body.tickets[0].customer._id).toBe(customer._id.toString());
    });

    // 8. Customer cannot view another customer's ticket
    test("Customer should not access another customer's ticket", async () => {
        const ticket = await Ticket.create({
            title: "Private customer ticket",
            description: "This ticket belongs to another customer.",
            customer: anotherCustomer._id
        });

        const res = await request(app)
            .get(`/api/tickets/${ticket._id}`)
            .set("Authorization", `Bearer ${customerToken}`);

        expect(res.statusCode).toBe(404);
        expect(res.body.success).toBe(false);
    });

    // 9. Admin can view any ticket
    test("Admin should be able to view any customer's ticket", async () => {
        const ticket = await Ticket.create({
            title: "Admin visibility test",
            description: "This ticket should be visible to the admin.",
            customer: anotherCustomer._id
        });

        const res = await request(app)
            .get(`/api/tickets/${ticket._id}`)
            .set("Authorization", `Bearer ${adminToken}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.ticket._id).toBe(ticket._id.toString());
    });

});
