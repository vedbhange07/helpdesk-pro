const express = require("express");

const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
    getQueueStats,
    getQueueJobs,
    getJobDetails,
    retryFailedJob,
    removeJob
} = require("../controllers/queueController");

const router = express.Router();

// Every queue monitoring route requires authentication + admin role
router.use(protect);
router.use(authorizeRoles("admin"));

/**
 * @swagger
 * tags:
 *   name: Queue Management
 *   description: Admin APIs for monitoring and managing notification jobs
 */

/**
 * @swagger
 * /api/admin/queues/notifications/stats:
 *   get:
 *     summary: Get notification queue statistics
 *     tags: [Queue Management]
 *     security:
 *       - BearerAuth: []
 *     responses:
  *       200:
 *         description: Queue statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/QueueStatsResponse'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin access required
 *       500:
 *         description: Failed to retrieve queue statistics
 */

/**
 * @swagger
 * /api/admin/queues/notifications/jobs:
 *   get:
 *     summary: Get notification jobs filtered by state
 *     tags: [Queue Management]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: state
 *         schema:
 *           type: string
 *           enum: [waiting, active, completed, failed, delayed]
 *           default: failed
 *         description: Job state to filter
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *           minimum: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *           minimum: 1
 *           maximum: 50
 *         description: Number of jobs per page (maximum 50)
 *     responses:
  *       200:
 *         description: Queue jobs retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/QueueJobsResponse'
 *       400:
 *         description: Invalid job state
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin access required
 *       500:
 *         description: Failed to retrieve queue jobs
 */

/**
 * @swagger
 * /api/admin/queues/notifications/jobs/{jobId}:
 *   get:
 *     summary: Get details of a notification job
 *     tags: [Queue Management]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: jobId
 *         required: true
 *         schema:
 *           type: string
 *         description: BullMQ job ID
 *     responses:
  *       200:
 *         description: Job details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/QueueJobDetailsResponse'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin access required
 *       404:
 *         description: Job not found
 *       500:
 *         description: Failed to retrieve job details
 */

/**
 * @swagger
 * /api/admin/queues/notifications/jobs/{jobId}/retry:
 *   post:
 *     summary: Retry a failed notification job
 *     tags: [Queue Management]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: jobId
 *         required: true
 *         schema:
 *           type: string
 *         description: BullMQ job ID
 *     responses:
  *       200:
 *         description: Failed job queued for retry
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/QueueActionResponse'
 *       400:
 *         description: Job is not in failed state
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin access required
 *       404:
 *         description: Job not found
 *       500:
 *         description: Failed to retry job
 */

/**
 * @swagger
 * /api/admin/queues/notifications/jobs/{jobId}/remove:
 *   post:
 *     summary: Remove a notification job
 *     tags: [Queue Management]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: jobId
 *         required: true
 *         schema:
 *           type: string
 *         description: BullMQ job ID
 *     responses:
  *       200:
 *         description: Job removed successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/QueueActionResponse'
 *       400:
 *         description: Job cannot be removed in its current state
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin access required
 *       404:
 *         description: Job not found
 *       500:
 *         description: Failed to remove job
 */


// Queue statistics
router.get("/notifications/stats", getQueueStats);

// Jobs filtered by state
router.get("/notifications/jobs", getQueueJobs);

// Single job details
router.get("/notifications/jobs/:jobId", getJobDetails);

// Retry failed job
router.post("/notifications/jobs/:jobId/retry", retryFailedJob);

// Remove waiting, failed, or delayed job
router.post("/notifications/jobs/:jobId/remove", removeJob);

module.exports = router;