const metrics = {
    totalRequests: 0,
    successfulRequests: 0,
    clientErrors: 0,
    serverErrors: 0,
    totalResponseTime: 0,
    slowRequests: 0
};

// Store analytics for individual API endpoints
const endpointMetrics = {};

const recordRequest = (method, endpoint, statusCode, responseTime) => {

    // Update global metrics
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

    // Create endpoint entry if it does not exist
    const key = `${method} ${endpoint}`;

    if (!endpointMetrics[key]) {
        endpointMetrics[key] = {
            method,
            endpoint,
            totalRequests: 0,
            successfulRequests: 0,
            clientErrors: 0,
            serverErrors: 0,
            totalResponseTime: 0,
            slowRequests: 0
        };
    }

    const endpointData = endpointMetrics[key];

    // Update endpoint statistics
    endpointData.totalRequests++;
    endpointData.totalResponseTime += responseTime;

    if (statusCode >= 200 && statusCode < 300) {
        endpointData.successfulRequests++;
    } else if (statusCode >= 400 && statusCode < 500) {
        endpointData.clientErrors++;
    } else if (statusCode >= 500) {
        endpointData.serverErrors++;
    }

    if (responseTime >= 1000) {
        endpointData.slowRequests++;
    }
};

// Get global monitoring statistics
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

// Get individual endpoint statistics
const getEndpointMetrics = () => {
    return Object.values(endpointMetrics).map(endpoint => ({
        ...endpoint,
        averageResponseTime: Number(
            (
                endpoint.totalResponseTime /
                endpoint.totalRequests
            ).toFixed(2)
        )
    }));
};

module.exports = {
    recordRequest,
    getMetrics,
    getEndpointMetrics
};