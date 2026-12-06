jest.mock("jsonwebtoken", () => ({
    verify: jest.fn()
}));

jest.mock("../models/User", () => ({
    findById: jest.fn()
}));

const jwt = require("jsonwebtoken");
const User = require("../models/User");
const protect = require("../middleware/authMiddleware");

const createResponse = () => {
    const res = {};

    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);

    return res;
};

describe("Auth Middleware Tests", () => {

    beforeEach(() => {
        jest.clearAllMocks();
    });

    test("should return 401 when authorization header is missing", async () => {
        const req = {
            headers: {}
        };

        const res = createResponse();
        const next = jest.fn();

        await protect(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);

        expect(res.json).toHaveBeenCalledWith({
            success: false,
            message: "Not authorized. Token missing."
        });

        expect(next).not.toHaveBeenCalled();
        expect(jwt.verify).not.toHaveBeenCalled();
    });

    test("should return 401 when authorization format is invalid", async () => {
        const req = {
            headers: {
                authorization: "Basic abc123"
            }
        };

        const res = createResponse();
        const next = jest.fn();

        await protect(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);

        expect(res.json).toHaveBeenCalledWith({
            success: false,
            message: "Not authorized. Token missing."
        });

        expect(next).not.toHaveBeenCalled();
    });

    test("should call next when token is valid and user is active", async () => {
        const user = {
            _id: "user123",
            name: "Test User",
            email: "test@example.com",
            role: "customer",
            isActive: true
        };

        const select = jest.fn().mockResolvedValue(user);

        jwt.verify.mockReturnValue({
            id: "user123"
        });

        User.findById.mockReturnValue({
            select
        });

        const req = {
            headers: {
                authorization: "Bearer valid-token"
            }
        };

        const res = createResponse();
        const next = jest.fn();

        await protect(req, res, next);

        expect(jwt.verify).toHaveBeenCalledWith(
            "valid-token",
            process.env.JWT_SECRET
        );

        expect(User.findById).toHaveBeenCalledWith("user123");

        expect(select).toHaveBeenCalledWith(
            "_id name email role isActive"
        );

        expect(req.user).toBe(user);
        expect(next).toHaveBeenCalledTimes(1);
        expect(res.status).not.toHaveBeenCalled();
    });

    test("should return 401 when user no longer exists", async () => {
        const select = jest.fn().mockResolvedValue(null);

        jwt.verify.mockReturnValue({
            id: "deleted-user"
        });

        User.findById.mockReturnValue({
            select
        });

        const req = {
            headers: {
                authorization: "Bearer valid-token"
            }
        };

        const res = createResponse();
        const next = jest.fn();

        await protect(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);

        expect(res.json).toHaveBeenCalledWith({
            success: false,
            message: "User no longer exists"
        });

        expect(next).not.toHaveBeenCalled();
    });

    test("should return 403 when user account is inactive", async () => {
        const user = {
            _id: "user123",
            isActive: false
        };

        const select = jest.fn().mockResolvedValue(user);

        jwt.verify.mockReturnValue({
            id: "user123"
        });

        User.findById.mockReturnValue({
            select
        });

        const req = {
            headers: {
                authorization: "Bearer valid-token"
            }
        };

        const res = createResponse();
        const next = jest.fn();

        await protect(req, res, next);

        expect(res.status).toHaveBeenCalledWith(403);

        expect(res.json).toHaveBeenCalledWith({
            success: false,
            message: "Your account is inactive"
        });

        expect(next).not.toHaveBeenCalled();
    });

    test("should return 401 when token verification fails", async () => {
        jwt.verify.mockImplementation(() => {
            throw new Error("Token expired");
        });

        const req = {
            headers: {
                authorization: "Bearer expired-token"
            }
        };

        const res = createResponse();
        const next = jest.fn();

        await protect(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);

        expect(res.json).toHaveBeenCalledWith({
            success: false,
            message: "Invalid or expired token"
        });

        expect(next).not.toHaveBeenCalled();
        expect(User.findById).not.toHaveBeenCalled();
    });

    test("should return 401 when database lookup fails", async () => {
        jwt.verify.mockReturnValue({
            id: "user123"
        });

        User.findById.mockImplementation(() => {
            throw new Error("Database error");
        });

        const req = {
            headers: {
                authorization: "Bearer valid-token"
            }
        };

        const res = createResponse();
        const next = jest.fn();

        await protect(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);

        expect(res.json).toHaveBeenCalledWith({
            success: false,
            message: "Invalid or expired token"
        });

        expect(next).not.toHaveBeenCalled();
    });

});