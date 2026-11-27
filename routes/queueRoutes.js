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