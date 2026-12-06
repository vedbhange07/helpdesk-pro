jest.mock("../services/monitoringService", () => ({
    getMetrics: jest.fn(),
    getEndpointMetrics: jest.fn(),
    getPerformanceReport: jest.fn(),
    getDashboardSummary: jest.fn()
}));

const monitoringService = require("../services/monitoringService");

const {
    getMonitoringStats,
    getEndpointAnalytics,
    getPerformanceReport,
    getDashboardSummary
} = require("../controllers/monitoringController");

const createResponse = () => {
    const res = {};

    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);

    return res;
};

describe("Monitoring Controller Tests", () => {

    beforeEach(() => {
        jest.clearAllMocks();
    });

    // GET MONITORING STATISTICS

    test("should return monitoring statistics successfully", () => {
        const metrics = {
            totalRequests: 100,
            successfulRequests: 95,
            failedRequests: 5
        };

        monitoringService.getMetrics.mockReturnValue(metrics);

        const req = {};
        const res = createResponse();

        getMonitoringStats(req, res);

        expect(monitoringService.getMetrics).toHaveBeenCalled();

        expect(res.status).toHaveBeenCalledWith(200);

        expect(res.json).toHaveBeenCalledWith({
            success: true,
            message: "API monitoring statistics retrieved successfully",
            data: metrics
        });
    });

    test("should return 500 when monitoring statistics fail", () => {
        monitoringService.getMetrics.mockImplementation(() => {
            throw new Error("Monitoring service error");
        });

        const req = {};
        const res = createResponse();

        getMonitoringStats(req, res);

        expect(res.status).toHaveBeenCalledWith(500);

        expect(res.json).toHaveBeenCalledWith({
            success: false,
            message: "Unable to retrieve monitoring statistics"
        });
    });

    // GET ENDPOINT ANALYTICS

    test("should return endpoint analytics successfully", () => {
        const endpoints = [
            { endpoint: "/api/v1/auth/login", requests: 50 },
            { endpoint: "/api/v1/tickets", requests: 100 }
        ];

        monitoringService.getEndpointMetrics.mockReturnValue(endpoints);

        const req = {};
        const res = createResponse();

        getEndpointAnalytics(req, res);

        expect(monitoringService.getEndpointMetrics).toHaveBeenCalled();

        expect(res.status).toHaveBeenCalledWith(200);

        expect(res.json).toHaveBeenCalledWith({
            success: true,
            message: "Endpoint analytics retrieved successfully",
            data: {
                totalEndpoints: 2,
                endpoints
            }
        });
    });

    test("should return 500 when endpoint analytics fail", () => {
        monitoringService.getEndpointMetrics.mockImplementation(() => {
            throw new Error("Endpoint analytics error");
        });

        const req = {};
        const res = createResponse();

        getEndpointAnalytics(req, res);

        expect(res.status).toHaveBeenCalledWith(500);

        expect(res.json).toHaveBeenCalledWith({
            success: false,
            message: "Unable to retrieve endpoint analytics"
        });
    });

    // GET PERFORMANCE REPORT

    test("should return performance report successfully", () => {
        const report = {
            averageResponseTime: 120,
            slowRequests: 3,
            totalRequests: 100
        };

        monitoringService.getPerformanceReport.mockReturnValue(report);

        const req = {};
        const res = createResponse();

        getPerformanceReport(req, res);

        expect(monitoringService.getPerformanceReport).toHaveBeenCalled();

        expect(res.status).toHaveBeenCalledWith(200);

        expect(res.json).toHaveBeenCalledWith({
            success: true,
            message: "API performance report retrieved successfully",
            data: report
        });
    });

    test("should return 500 when performance report fails", () => {
        monitoringService.getPerformanceReport.mockImplementation(() => {
            throw new Error("Performance report error");
        });

        const req = {};
        const res = createResponse();

        getPerformanceReport(req, res);

        expect(res.status).toHaveBeenCalledWith(500);

        expect(res.json).toHaveBeenCalledWith({
            success: false,
            message: "Unable to retrieve performance report"
        });
    });

    // GET DASHBOARD SUMMARY

    test("should return dashboard summary successfully", () => {
        const summary = {
            totalRequests: 500,
            successRate: "98%",
            averageResponseTime: 150
        };

        monitoringService.getDashboardSummary.mockReturnValue(summary);

        const req = {};
        const res = createResponse();

        getDashboardSummary(req, res);

        expect(monitoringService.getDashboardSummary).toHaveBeenCalled();

        expect(res.status).toHaveBeenCalledWith(200);

        expect(res.json).toHaveBeenCalledWith({
            success: true,
            message: "API dashboard summary retrieved successfully",
            data: summary
        });
    });

    test("should return 500 when dashboard summary fails", () => {
        monitoringService.getDashboardSummary.mockImplementation(() => {
            throw new Error("Dashboard summary error");
        });

        const req = {};
        const res = createResponse();

        getDashboardSummary(req, res);

        expect(res.status).toHaveBeenCalledWith(500);

        expect(res.json).toHaveBeenCalledWith({
            success: false,
            message: "Unable to retrieve API dashboard summary"
        });
    });

});