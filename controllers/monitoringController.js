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

module.exports = {
    getMonitoringStats,
    getEndpointAnalytics
};