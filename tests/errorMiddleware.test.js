jest.mock("../utils/logger", () => ({
    error: jest.fn()
}));

const logger = require("../utils/logger");
const errorMiddleware = require("../middleware/errorMiddleware");

describe("Error Middleware Tests", () => {

    let req;
    let res;
    let next;

    beforeEach(() => {
        jest.clearAllMocks();

        req = {
            method: "GET",
            originalUrl: "/api/v1/tickets"
        };

        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn()
        };

        next = jest.fn();
    });

    // 1. Default internal server error
    test("should return 500 when statusCode is missing", () => {
        const error = new Error("Database connection failed");

        errorMiddleware(error, req, res, next);

        expect(res.status).toHaveBeenCalledWith(500);

        expect(res.json).toHaveBeenCalledWith({
            success: false,
            message: "Internal Server Error"
        });
    });

    // 2. Custom error status
    test("should return the custom error status code", () => {
        const error = new Error("Ticket not found");
        error.statusCode = 404;

        errorMiddleware(error, req, res, next);

        expect(res.status).toHaveBeenCalledWith(404);

        expect(res.json).toHaveBeenCalledWith({
            success: false,
            message: "Ticket not found"
        });
    });

    // 3. Hide internal error message
    test("should hide internal error details for status 500", () => {
        const error = new Error("Sensitive database details");
        error.statusCode = 500;

        errorMiddleware(error, req, res, next);

        expect(res.json).toHaveBeenCalledWith({
            success: false,
            message: "Internal Server Error"
        });
    });

    // 4. Preserve client error message
    test("should return the original message for non-500 errors", () => {
        const error = new Error("Invalid request");
        error.statusCode = 400;

        errorMiddleware(error, req, res, next);

        expect(res.status).toHaveBeenCalledWith(400);

        expect(res.json).toHaveBeenCalledWith({
            success: false,
            message: "Invalid request"
        });
    });

    // 5. Winston logging
    test("should log complete error details", () => {
        const error = new Error("Something went wrong");
        error.statusCode = 503;

        errorMiddleware(error, req, res, next);

        expect(logger.error).toHaveBeenCalledWith(
            "API Error",
            {
                method: "GET",
                url: "/api/v1/tickets",
                statusCode: 503,
                message: "Something went wrong",
                stack: error.stack
            }
        );
    });

    // 6. Missing status code in logging
    test("should log status code 500 when statusCode is missing", () => {
        const error = new Error("Unexpected error");

        errorMiddleware(error, req, res, next);

        expect(logger.error).toHaveBeenCalledWith(
            "API Error",
            expect.objectContaining({
                statusCode: 500,
                message: "Unexpected error"
            })
        );
    });

});