const authorizeRoles = require("../middleware/roleMiddleware");

describe("Role Middleware Tests", () => {

    let req;
    let res;
    let next;

    beforeEach(() => {
        req = {
            user: null
        };

        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn()
        };

        next = jest.fn();
    });

    test("should return 401 when user is not authenticated", () => {
        const middleware = authorizeRoles("admin");

        middleware(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({
            success: false,
            message: "Please authenticate first"
        });
        expect(next).not.toHaveBeenCalled();
    });

    test("should return 403 when user role is not allowed", () => {
        req.user = {
            role: "customer"
        };

        const middleware = authorizeRoles("admin");

        middleware(req, res, next);

        expect(res.status).toHaveBeenCalledWith(403);
        expect(res.json).toHaveBeenCalledWith({
            success: false,
            message: "You do not have permission to access this resource"
        });
        expect(next).not.toHaveBeenCalled();
    });

    test("should call next when user has an allowed role", () => {
        req.user = {
            role: "admin"
        };

        const middleware = authorizeRoles("admin");

        middleware(req, res, next);

        expect(next).toHaveBeenCalledTimes(1);
        expect(res.status).not.toHaveBeenCalled();
    });

    test("should allow user when role matches one of multiple allowed roles", () => {
        req.user = {
            role: "agent"
        };

        const middleware = authorizeRoles("admin", "agent");

        middleware(req, res, next);

        expect(next).toHaveBeenCalledTimes(1);
        expect(res.status).not.toHaveBeenCalled();
    });

    test("should reject user when role does not match any allowed role", () => {
        req.user = {
            role: "customer"
        };

        const middleware = authorizeRoles("admin", "agent");

        middleware(req, res, next);

        expect(res.status).toHaveBeenCalledWith(403);
        expect(next).not.toHaveBeenCalled();
    });

});