const User = require("../models/User");
const bcrypt = require("bcryptjs");
const generateToken = require("../utils/generateToken");

const {
    registerUser,
    loginUser,
    getProfile
} = require("../controllers/authController");

jest.mock("../models/User", () => ({
    findOne: jest.fn(),
    create: jest.fn()
}));

jest.mock("bcryptjs", () => ({
    hash: jest.fn(),
    compare: jest.fn()
}));

jest.mock("../utils/generateToken", () => jest.fn());

const createResponse = () => {
    const res = {};

    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);

    return res;
};

describe("Auth Controller Unit Tests", () => {

    beforeEach(() => {
        jest.clearAllMocks();
        jest.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    // REGISTER TESTS

    test("Should register a new user successfully", async () => {
        User.findOne.mockResolvedValue(null);
        bcrypt.hash.mockResolvedValue("hashedPassword");

        User.create.mockResolvedValue({
            _id: "user123",
            name: "Test User",
            email: "test@example.com",
            role: "customer"
        });

        generateToken.mockReturnValue("test-token");

        const req = {
            body: {
                name: "Test User",
                email: "test@example.com",
                password: "Password123"
            }
        };

        const res = createResponse();

        await registerUser(req, res);

        expect(bcrypt.hash).toHaveBeenCalledWith(
            "Password123",
            12
        );

        expect(User.create).toHaveBeenCalledWith({
            name: "Test User",
            email: "test@example.com",
            password: "hashedPassword",
            role: "customer"
        });

        expect(res.status).toHaveBeenCalledWith(201);
        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({
                success: true,
                token: "test-token"
            })
        );
    });

    test("Should reject registration when email already exists", async () => {
        User.findOne.mockResolvedValue({
            email: "test@example.com"
        });

        const req = {
            body: {
                name: "Test User",
                email: "test@example.com",
                password: "Password123"
            }
        };

        const res = createResponse();

        await registerUser(req, res);

        expect(res.status).toHaveBeenCalledWith(409);
        expect(User.create).not.toHaveBeenCalled();
    });

    test("Should handle duplicate key database error during registration", async () => {
        User.findOne.mockResolvedValue(null);
        bcrypt.hash.mockResolvedValue("hashedPassword");

        const error = new Error("Duplicate key");
        error.code = 11000;

        User.create.mockRejectedValue(error);

        const req = {
            body: {
                name: "Test User",
                email: "test@example.com",
                password: "Password123"
            }
        };

        const res = createResponse();

        await registerUser(req, res);

        expect(res.status).toHaveBeenCalledWith(409);
    });

    test("Should handle unexpected registration errors", async () => {
        User.findOne.mockRejectedValue(
            new Error("Database unavailable")
        );

        const req = {
            body: {
                name: "Test User",
                email: "test@example.com",
                password: "Password123"
            }
        };

        const res = createResponse();

        await registerUser(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({
            success: false,
            message: "Internal server error"
        });
    });

    // LOGIN TESTS

    test("Should login successfully with valid credentials", async () => {
        const user = {
            _id: "user123",
            name: "Test User",
            email: "test@example.com",
            role: "customer",
            isActive: true,
            password: "hashedPassword"
        };

        User.findOne.mockReturnValue({
            select: jest.fn().mockResolvedValue(user)
        });

        bcrypt.compare.mockResolvedValue(true);
        generateToken.mockReturnValue("login-token");

        const req = {
            body: {
                email: "test@example.com",
                password: "Password123"
            }
        };

        const res = createResponse();

        await loginUser(req, res);

        expect(bcrypt.compare).toHaveBeenCalledWith(
            "Password123",
            "hashedPassword"
        );

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({
                success: true,
                token: "login-token"
            })
        );
    });

    test("Should reject login when account is inactive", async () => {
        User.findOne.mockReturnValue({
            select: jest.fn().mockResolvedValue({
                isActive: false
            })
        });

        const req = {
            body: {
                email: "inactive@example.com",
                password: "Password123"
            }
        };

        const res = createResponse();

        await loginUser(req, res);

        expect(res.status).toHaveBeenCalledWith(403);
        expect(bcrypt.compare).not.toHaveBeenCalled();
    });

    test("Should reject login when password does not match", async () => {
        User.findOne.mockReturnValue({
            select: jest.fn().mockResolvedValue({
                isActive: true,
                password: "hashedPassword"
            })
        });

        bcrypt.compare.mockResolvedValue(false);

        const req = {
            body: {
                email: "test@example.com",
                password: "WrongPassword"
            }
        };

        const res = createResponse();

        await loginUser(req, res);

        expect(res.status).toHaveBeenCalledWith(401);
    });

    test("Should handle unexpected login errors", async () => {
        User.findOne.mockReturnValue({
            select: jest.fn().mockRejectedValue(
                new Error("Database unavailable")
            )
        });

        const req = {
            body: {
                email: "test@example.com",
                password: "Password123"
            }
        };

        const res = createResponse();

        await loginUser(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
    });

    // PROFILE TESTS

    test("Should return the authenticated user's profile", async () => {
        const req = {
            user: {
                _id: "user123",
                name: "Test User",
                email: "test@example.com",
                role: "customer"
            }
        };

        const res = createResponse();

        await getProfile(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({
            success: true,
            user: {
                id: "user123",
                name: "Test User",
                email: "test@example.com",
                role: "customer"
            }
        });
    });

    test("Should handle profile errors", async () => {
        const req = {
            get user() {
                throw new Error("Profile unavailable");
            }
        };

        const res = createResponse();

        await getProfile(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({
            success: false,
            message: "Internal server error"
        });
    });

});