const express = require("express");

const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
    getMonitoringStats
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

module.exports = router;