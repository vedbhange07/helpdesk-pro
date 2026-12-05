const monitoringService = require("../services/monitoringService");

// Get API Monitoring Statistics
const getMonitoringStats = (req, res) => {
    try {
        const metrics = monitoringService.getMetrics();

        res.status(200).json({
            success: true,
            message: "API monitoring statistics retrieved successfully",
            data: metrics
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to retrieve monitoring statistics"
        });
    }
};

// Get Endpoint Analytics
const getEndpointAnalytics = (req, res) => {
    try {
        const endpoints = monitoringService.getEndpointMetrics();

        res.status(200).json({
            success: true,
            message: "Endpoint analytics retrieved successfully",
            data: {
                totalEndpoints: endpoints.length,
                endpoints
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to retrieve endpoint analytics"
        });
    }
};
// Get API Performance Report
const getPerformanceReport = (req, res) => {
    try {
        const report = monitoringService.getPerformanceReport();

        res.status(200).json({
            success: true,
            message: "API performance report retrieved successfully",
            data: report
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to retrieve performance report"
        });
    }
};
// Get API Dashboard Summary
const getDashboardSummary = (req, res) => {
    try {
        const summary = monitoringService.getDashboardSummary();

        res.status(200).json({
            success: true,
            message: "API dashboard summary retrieved successfully",
            data: summary
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to retrieve API dashboard summary"
        });
    }
};

module.exports = {
    getMonitoringStats,
    getEndpointAnalytics,
    getPerformanceReport,
    getDashboardSummary
};