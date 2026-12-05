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

module.exports = {
    getMonitoringStats
};