
let monitoringService;

beforeEach(() => {
    // Reset module state before every test
    jest.resetModules();
    monitoringService = require("../services/monitoringService");
});

describe("Monitoring Service Tests", () => {

    // Test 1: Initial metrics
    test("should return zero metrics initially", () => {
        const metrics = monitoringService.getMetrics();

        expect(metrics.totalRequests).toBe(0);
        expect(metrics.successfulRequests).toBe(0);
        expect(metrics.clientErrors).toBe(0);
        expect(metrics.serverErrors).toBe(0);
        expect(metrics.averageResponseTime).toBe(0);
    });

    // Test 2: Record API requests
    test("should correctly record successful and failed requests", () => {
        monitoringService.recordRequest("GET", "/tickets", 200, 100);
        monitoringService.recordRequest("GET", "/tickets", 404, 200);
        monitoringService.recordRequest("POST", "/tickets", 500, 1500);

        const metrics = monitoringService.getMetrics();

        expect(metrics.totalRequests).toBe(3);
        expect(metrics.successfulRequests).toBe(1);
        expect(metrics.clientErrors).toBe(1);
        expect(metrics.serverErrors).toBe(1);
        expect(metrics.slowRequests).toBe(1);
        expect(metrics.averageResponseTime).toBe(600);
    });

    // Test 3: Error-rate analysis
    test("should calculate API error rates correctly", () => {
        monitoringService.recordRequest("GET", "/tickets", 200, 100);
        monitoringService.recordRequest("GET", "/tickets", 404, 200);
        monitoringService.recordRequest("POST", "/tickets", 500, 300);

        const analysis = monitoringService.getErrorRateAnalysis();

        expect(analysis.totalRequests).toBe(3);
        expect(analysis.successRate).toBe(33.33);
        expect(analysis.clientErrorRate).toBe(33.33);
        expect(analysis.serverErrorRate).toBe(33.33);
        expect(analysis.overallErrorRate).toBe(66.67);
    });

    // Test 4: Endpoint analytics
    test("should calculate individual endpoint statistics", () => {
        monitoringService.recordRequest("GET", "/tickets", 200, 100);
        monitoringService.recordRequest("GET", "/tickets", 200, 200);

        const endpoints = monitoringService.getEndpointMetrics();

        expect(endpoints).toHaveLength(1);
        expect(endpoints[0].endpoint).toBe("/tickets");
        expect(endpoints[0].totalRequests).toBe(2);
        expect(endpoints[0].averageResponseTime).toBe(150);
    });

    // Test 5: Performance report
    test("should return the top five most accessed and slowest endpoints", () => {
        for (let i = 1; i <= 6; i++) {
            for (let j = 0; j < i; j++) {
                monitoringService.recordRequest(
                    "GET",
                    `/endpoint-${i}`,
                    200,
                    i * 100
                );
            }
        }

        const report = monitoringService.getPerformanceReport();

        expect(report.mostAccessedEndpoints).toHaveLength(5);
        expect(report.slowestEndpoints).toHaveLength(5);

        expect(report.mostAccessedEndpoints[0].endpoint)
            .toBe("/endpoint-6");

        expect(report.slowestEndpoints[0].endpoint)
            .toBe("/endpoint-6");
    });

    // Test 6: Healthy dashboard
    test("should return Healthy status for successful fast requests", () => {
        monitoringService.recordRequest("GET", "/tickets", 200, 100);
        monitoringService.recordRequest("POST", "/tickets", 201, 200);

        const dashboard = monitoringService.getDashboardSummary();

        expect(dashboard.healthStatus).toBe("Healthy");
        expect(dashboard.overview.totalRequests).toBe(2);
        expect(dashboard.overview.totalErrors).toBe(0);
    });

    // Test 7: Warning dashboard
    test("should return Warning status when API error rate is high", () => {
        monitoringService.recordRequest("GET", "/tickets", 200, 100);
        monitoringService.recordRequest("POST", "/tickets", 500, 1500);

        const dashboard = monitoringService.getDashboardSummary();

        expect(dashboard.healthStatus).toBe("Warning");
        expect(dashboard.errorAnalysis.overallErrorRate).toBe(50);
        expect(dashboard.overview.slowRequests).toBe(1);
    });
    // Test 8: Empty dashboard
test("should handle dashboard when no API traffic exists", () => {
    const dashboard = monitoringService.getDashboardSummary();

    expect(dashboard.overview.totalRequests).toBe(0);
    expect(dashboard.overview.totalErrors).toBe(0);
    expect(dashboard.healthStatus).toBe("Healthy");

    expect(dashboard.insights).toContain(
        "No API traffic recorded yet."
    );

    expect(dashboard.performanceReport.mostAccessedEndpoints)
        .toHaveLength(0);

    expect(dashboard.performanceReport.slowestEndpoints)
        .toHaveLength(0);
});
    // Test 9: High average response time
test("should report high average response time", () => {
    monitoringService.recordRequest(
        "GET",
        "/slow-api",
        200,
        2000
    );

    const dashboard = monitoringService.getDashboardSummary();

    expect(dashboard.overview.averageResponseTime).toBe(2000);

    expect(dashboard.insights).toContain(
        "Average response time is high. Optimize slow API operations."
    );

    expect(dashboard.healthStatus).toBe("Warning");
});

});
