const express = require("express");

const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
    getMonitoringStats,
    getEndpointAnalytics,
    getPerformanceReport,
    getDashboardSummary
} = require("../controllers/monitoringController");
const router = express.Router();

// Admin-only monitoring access
router.use(protect);
router.use(authorizeRoles("admin"));

/**
 * @swagger
 * /api/monitoring/stats:
 *   get:
 *     summary: Get API monitoring statistics
 *     tags: [API Monitoring]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Monitoring statistics retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin access required
 *       500:
 *         description: Unable to retrieve monitoring statistics
 */

// Get API monitoring statistics
router.get("/stats", getMonitoringStats);

/**
 * @swagger
 * /api/monitoring/endpoints:
 *   get:
 *     summary: Get analytics for individual API endpoints
 *     tags: [API Monitoring]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Endpoint analytics retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin access required
 *       500:
 *         description: Unable to retrieve endpoint analytics
 */
// Get endpoint analytics
router.get("/endpoints", getEndpointAnalytics);

/**
 * @swagger
 * /api/monitoring/performance:
 *   get:
 *     summary: Get API performance report
 *     tags: [API Monitoring]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Performance report retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin access required
 *       500:
 *         description: Unable to retrieve performance report
 */
// Get API performance report
router.get("/performance", getPerformanceReport);

/**
 * @swagger
 * /api/monitoring/dashboard:
 *   get:
 *     summary: Get API analytics dashboard summary
 *     tags: [API Monitoring]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard summary retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin access required
 *       500:
 *         description: Unable to retrieve dashboard summary
 */
// Get API dashboard summary
router.get("/dashboard", getDashboardSummary);

module.exports = router;