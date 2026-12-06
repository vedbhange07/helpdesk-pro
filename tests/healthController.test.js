jest.mock("../services/healthService", () => ({
    getSystemHealth: jest.fn()
}));

jest.mock("../utils/logger", () => ({
    error: jest.fn()
}));

const { getSystemHealth } = require("../services/healthService");
const logger = require("../utils/logger");
const { getHealthStatus } = require("../controllers/healthController");

const createResponse = () => {
    const res = {};

    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);

    return res;
};

describe("Health Controller Tests", () => {

    beforeEach(() => {
        jest.clearAllMocks();
    });

    test("should return 200 when system is healthy", async () => {
        const health = {
            status: "healthy",
            database: {
                status: "connected"
            }
        };

        const worker = {};

        getSystemHealth.mockResolvedValue(health);

        const req = {
            app: {
                get: jest.fn().mockReturnValue(worker)
            }
        };

        const res = createResponse();
        const next = jest.fn();

        await getHealthStatus(req, res, next);

        expect(req.app.get).toHaveBeenCalledWith("notificationWorker");
        expect(getSystemHealth).toHaveBeenCalledWith(worker);

        expect(res.status).toHaveBeenCalledWith(200);

        expect(res.json).toHaveBeenCalledWith({
            success: true,
            message: "System health check completed",
            data: health
        });

        expect(next).not.toHaveBeenCalled();
    });

    test("should return 503 when system is unhealthy", async () => {
        const health = {
            status: "unhealthy",
            database: {
                status: "disconnected"
            }
        };

        const worker = {};

        getSystemHealth.mockResolvedValue(health);

        const req = {
            app: {
                get: jest.fn().mockReturnValue(worker)
            }
        };

        const res = createResponse();
        const next = jest.fn();

        await getHealthStatus(req, res, next);

        expect(getSystemHealth).toHaveBeenCalledWith(worker);

        expect(res.status).toHaveBeenCalledWith(503);

        expect(res.json).toHaveBeenCalledWith({
            success: false,
            message: "System health check completed",
            data: health
        });

        expect(next).not.toHaveBeenCalled();
    });

    test("should log error and call next when health check fails", async () => {
        const error = new Error("Health service unavailable");
        const worker = {};

        getSystemHealth.mockRejectedValue(error);

        const req = {
            app: {
                get: jest.fn().mockReturnValue(worker)
            }
        };

        const res = createResponse();
        const next = jest.fn();

        await getHealthStatus(req, res, next);

        expect(logger.error).toHaveBeenCalledWith(
            "Health check failed",
            {
                message: error.message,
                stack: error.stack
            }
        );

        expect(next).toHaveBeenCalledWith(error);

        expect(res.status).not.toHaveBeenCalled();
        expect(res.json).not.toHaveBeenCalled();
    });

});