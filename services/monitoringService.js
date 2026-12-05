const metrics = {
    totalRequests: 0,
    successfulRequests: 0,
    clientErrors: 0,
    serverErrors: 0,
    totalResponseTime: 0,
    slowRequests: 0
};

const recordRequest = (statusCode, responseTime) => {
    metrics.totalRequests++;

    metrics.totalResponseTime += responseTime;

    if (statusCode >= 200 && statusCode < 300) {
        metrics.successfulRequests++;
    } else if (statusCode >= 400 && statusCode < 500) {
        metrics.clientErrors++;
    } else if (statusCode >= 500) {
        metrics.serverErrors++;
    }

    if (responseTime >= 1000) {
        metrics.slowRequests++;
    }
};

const getMetrics = () => {
    const averageResponseTime =
        metrics.totalRequests > 0
            ? metrics.totalResponseTime / metrics.totalRequests
            : 0;

    return {
        ...metrics,
        averageResponseTime: Number(averageResponseTime.toFixed(2))
    };
};

module.exports = {
    recordRequest,
    getMetrics
};