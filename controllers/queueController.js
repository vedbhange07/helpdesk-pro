const notificationQueue = require("../queues/notificationQueue");
const logger = require("../utils/logger");

// 1. QUEUE STATISTICS
const getQueueStats = async (req, res) => {
    try {
        const counts = await notificationQueue.getJobCounts(
            "waiting",
            "active",
            "completed",
            "failed",
            "delayed",
            "paused"
        );

        const isPaused = await notificationQueue.isPaused();

        return res.status(200).json({
            success: true,
            queue: "notificationQueue",
            isPaused,
            stats: counts
        });
    } catch (error) {
        logger.error("Queue stats error", {
        message: error.message,
        stack: error.stack
    });

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve queue statistics"
        });
    }
};


// 2. LIST JOBS BY STATE
const getQueueJobs = async (req, res) => {
    try {
        const allowedStates = [
            "waiting",
            "active",
            "completed",
            "failed",
            "delayed"
        ];

        const state = req.query.state || "failed";

        if (!allowedStates.includes(state)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job state",
                allowedStates
            });
        }

        const page = Math.max(parseInt(req.query.page) || 1, 1);
        const limit = Math.min(
            Math.max(parseInt(req.query.limit) || 10, 1),
            50
        );

        const start = (page - 1) * limit;
        const end = start + limit - 1;

        const jobs = await notificationQueue.getJobs(
            [state],
            start,
            end,
            true
        );

        const jobData = await Promise.all(
            jobs.map(async (job) => ({
                id: job.id,
                name: job.name,
                data: job.data,
                attemptsMade: job.attemptsMade,
                timestamp: job.timestamp,
                processedOn: job.processedOn || null,
                finishedOn: job.finishedOn || null,
                failedReason: job.failedReason || null,
                state: await job.getState()
            }))
        );

        const total = await notificationQueue.getJobCountByTypes(state);

        return res.status(200).json({
            success: true,
            state,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            },
            jobs: jobData
        });
    } catch (error) {
        logger.error("Queue jobs error", {
            message: error.message,
            stack: error.stack
        });
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve queue jobs"
        });
    }
};


// 3. GET SINGLE JOB DETAILS
const getJobDetails = async (req, res) => {
    try {
        const job = await notificationQueue.getJob(req.params.jobId);

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Job not found"
            });
        }

        const state = await job.getState();

        return res.status(200).json({
            success: true,
            job: {
                id: job.id,
                name: job.name,
                data: job.data,
                state,
                attemptsMade: job.attemptsMade,
                maxAttempts: job.opts.attempts || 1,
                timestamp: job.timestamp,
                processedOn: job.processedOn || null,
                finishedOn: job.finishedOn || null,
                failedReason: job.failedReason || null,
                returnValue: job.returnvalue || null,
                stacktrace: job.stacktrace || []
            }
        });
    } catch (error) {
        logger.error("Job details error", {
        message: error.message,
        stack: error.stack
    });

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve job details"
        });
    }
};


// 4. RETRY FAILED JOB
const retryFailedJob = async (req, res) => {
    try {
        const job = await notificationQueue.getJob(req.params.jobId);

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Job not found"
            });
        }

        const state = await job.getState();

        if (state !== "failed") {
            return res.status(400).json({
                success: false,
                message: `Only failed jobs can be retried. Current state: ${state}`
            });
        }

        await job.retry();

        return res.status(200).json({
            success: true,
            message: "Failed job queued for retry",
            jobId: job.id
        });
    } catch (error) {
       logger.error("Retry job error", {
        message: error.message,
        stack: error.stack
    });
            return res.status(500).json({
            success: false,
            message: "Failed to retry job"
        });
    }
};


// 5. REMOVE JOB
const removeJob = async (req, res) => {
    try {
        const job = await notificationQueue.getJob(req.params.jobId);

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Job not found"
            });
        }

        const state = await job.getState();

        if (!["waiting", "failed", "delayed"].includes(state)) {
            return res.status(400).json({
                success: false,
                message: `Cannot remove job in ${state} state`
            });
        }

        await job.remove();

        return res.status(200).json({
            success: true,
            message: "Job removed successfully",
            jobId: req.params.jobId
        });
    } catch (error) {
        logger.error("Remove job error", {
        message: error.message,
        stack: error.stack
    });

        return res.status(500).json({
            success: false,
            message: "Failed to remove job"
        });
    }
};


module.exports = {
    getQueueStats,
    getQueueJobs,
    getJobDetails,
    retryFailedJob,
    removeJob
};