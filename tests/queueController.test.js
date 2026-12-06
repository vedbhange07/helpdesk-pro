
const mockQueue = {
    getJobCounts: jest.fn(),
    isPaused: jest.fn(),
    getJobs: jest.fn(),
    getJobCountByTypes: jest.fn(),
    getJob: jest.fn()
};

jest.mock("../queues/notificationQueue", () => mockQueue);

jest.mock("../utils/logger", () => ({
    error: jest.fn()
}));

const notificationQueue = require("../queues/notificationQueue");
const logger = require("../utils/logger");

const {
    getQueueStats,
    getQueueJobs,
    getJobDetails,
    retryFailedJob,
    removeJob
} = require("../controllers/queueController");

const createResponse = () => {
    const res = {};

    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);

    return res;
};

describe("Queue Controller Unit Tests", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    // 1. QUEUE STATISTICS

    test("Should return queue statistics successfully", async () => {
        notificationQueue.getJobCounts.mockResolvedValue({
            waiting: 2,
            active: 1,
            completed: 5,
            failed: 0
        });

        notificationQueue.isPaused.mockResolvedValue(false);

        const req = {};
        const res = createResponse();

        await getQueueStats(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({
                success: true,
                queue: "notificationQueue",
                isPaused: false
            })
        );
    });

    test("Should handle queue statistics errors", async () => {
        notificationQueue.getJobCounts.mockRejectedValue(
            new Error("Redis failed")
        );

        const req = {};
        const res = createResponse();

        await getQueueStats(req, res);

        expect(logger.error).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(500);
    });

    // 2. LIST QUEUE JOBS

    test("Should return failed jobs by default", async () => {
        const job = {
            id: "job-1",
            name: "sendNotification",
            data: { userId: "123" },
            attemptsMade: 1,
            timestamp: 1000,
            processedOn: null,
            finishedOn: null,
            failedReason: "Temporary error",
            getState: jest.fn().mockResolvedValue("failed")
        };

        notificationQueue.getJobs.mockResolvedValue([job]);
        notificationQueue.getJobCountByTypes.mockResolvedValue(1);

        const req = { query: {} };
        const res = createResponse();

        await getQueueJobs(req, res);

        expect(notificationQueue.getJobs).toHaveBeenCalledWith(
            ["failed"], 0, 9, true
        );

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({
                success: true,
                state: "failed",
                jobs: expect.any(Array)
            })
        );
    });

    test("Should reject an invalid job state", async () => {
        const req = {
            query: { state: "unknown" }
        };

        const res = createResponse();

        await getQueueJobs(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(notificationQueue.getJobs).not.toHaveBeenCalled();
    });

    test("Should apply pagination and limit correctly", async () => {
        notificationQueue.getJobs.mockResolvedValue([]);
        notificationQueue.getJobCountByTypes.mockResolvedValue(0);

        const req = {
            query: {
                state: "completed",
                page: "2",
                limit: "100"
            }
        };

        const res = createResponse();

        await getQueueJobs(req, res);

        expect(notificationQueue.getJobs).toHaveBeenCalledWith(
            ["completed"], 50, 99, true
        );

        expect(res.status).toHaveBeenCalledWith(200);
    });

    test("Should handle queue jobs errors", async () => {
        notificationQueue.getJobs.mockRejectedValue(
            new Error("Queue unavailable")
        );

        const req = { query: {} };
        const res = createResponse();

        await getQueueJobs(req, res);

        expect(logger.error).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(500);
    });

    // 3. GET SINGLE JOB DETAILS

    test("Should return job details successfully", async () => {
        const job = {
            id: "job-1",
            name: "sendNotification",
            data: { userId: "123" },
            opts: { attempts: 5 },
            attemptsMade: 2,
            timestamp: 1000,
            processedOn: 1100,
            finishedOn: 1200,
            failedReason: null,
            returnvalue: { success: true },
            stacktrace: [],
            getState: jest.fn().mockResolvedValue("completed")
        };

        notificationQueue.getJob.mockResolvedValue(job);

        const req = { params: { jobId: "job-1" } };
        const res = createResponse();

        await getJobDetails(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({
                success: true,
                job: expect.objectContaining({
                    id: "job-1",
                    state: "completed",
                    maxAttempts: 5
                })
            })
        );
    });

    test("Should return 404 when job does not exist", async () => {
        notificationQueue.getJob.mockResolvedValue(null);

        const req = { params: { jobId: "missing" } };
        const res = createResponse();

        await getJobDetails(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
    });

    test("Should handle job details errors", async () => {
        notificationQueue.getJob.mockRejectedValue(
            new Error("Database error")
        );

        const req = { params: { jobId: "job-1" } };
        const res = createResponse();

        await getJobDetails(req, res);

        expect(logger.error).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(500);
    });

    // 4. RETRY FAILED JOB

    test("Should retry a failed job successfully", async () => {
        const job = {
            id: "job-1",
            getState: jest.fn().mockResolvedValue("failed"),
            retry: jest.fn().mockResolvedValue()
        };

        notificationQueue.getJob.mockResolvedValue(job);

        const req = { params: { jobId: "job-1" } };
        const res = createResponse();

        await retryFailedJob(req, res);

        expect(job.retry).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(200);
    });

    test("Should return 404 when retry job does not exist", async () => {
        notificationQueue.getJob.mockResolvedValue(null);

        const req = { params: { jobId: "missing" } };
        const res = createResponse();

        await retryFailedJob(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
    });

    test("Should reject retrying a non-failed job", async () => {
        const job = {
            getState: jest.fn().mockResolvedValue("completed"),
            retry: jest.fn()
        };

        notificationQueue.getJob.mockResolvedValue(job);

        const req = { params: { jobId: "job-1" } };
        const res = createResponse();

        await retryFailedJob(req, res);

        expect(job.retry).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
    });

    test("Should handle retry errors", async () => {
        notificationQueue.getJob.mockRejectedValue(
            new Error("Retry failed")
        );

        const req = { params: { jobId: "job-1" } };
        const res = createResponse();

        await retryFailedJob(req, res);

        expect(logger.error).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(500);
    });

    // 5. REMOVE JOB

    test("Should remove a waiting job successfully", async () => {
        const job = {
            getState: jest.fn().mockResolvedValue("waiting"),
            remove: jest.fn().mockResolvedValue()
        };

        notificationQueue.getJob.mockResolvedValue(job);

        const req = { params: { jobId: "job-1" } };
        const res = createResponse();

        await removeJob(req, res);

        expect(job.remove).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(200);
    });

    test("Should return 404 when removal job does not exist", async () => {
        notificationQueue.getJob.mockResolvedValue(null);

        const req = { params: { jobId: "missing" } };
        const res = createResponse();

        await removeJob(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
    });

    test("Should reject removal of an active job", async () => {
        const job = {
            getState: jest.fn().mockResolvedValue("active"),
            remove: jest.fn()
        };

        notificationQueue.getJob.mockResolvedValue(job);

        const req = { params: { jobId: "job-1" } };
        const res = createResponse();

        await removeJob(req, res);

        expect(job.remove).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
    });

    test("Should handle removal errors", async () => {
        notificationQueue.getJob.mockRejectedValue(
            new Error("Removal failed")
        );

        const req = { params: { jobId: "job-1" } };
        const res = createResponse();

        await removeJob(req, res);

        expect(logger.error).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(500);
    });
});
