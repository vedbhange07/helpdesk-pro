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
// Get API error-rate analysis
const getErrorRateAnalysis = () => {
    const totalRequests = metrics.totalRequests;

    const totalErrors =
        metrics.clientErrors + metrics.serverErrors;

    const calculatePercentage = (value) => {
        return totalRequests > 0
            ? Number(((value / totalRequests) * 100).toFixed(2))
            : 0;
    };

    return {
        totalRequests,
        successfulRequests: metrics.successfulRequests,
        clientErrors: metrics.clientErrors,
        serverErrors: metrics.serverErrors,
        totalErrors,
        successRate: calculatePercentage(metrics.successfulRequests),
        clientErrorRate: calculatePercentage(metrics.clientErrors),
        serverErrorRate: calculatePercentage(metrics.serverErrors),
        overallErrorRate: calculatePercentage(totalErrors)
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
// Get API dashboard summary
const getDashboardSummary = () => {
    const globalMetrics = getMetrics();
    const errorAnalysis = getErrorRateAnalysis();
    const endpoints = getEndpointMetrics();
    const performanceReport = getPerformanceReport();
        // Generate performance insights
    const insights = [];

    if (globalMetrics.totalRequests === 0) {
        insights.push("No API traffic recorded yet.");
    } else {
        if (errorAnalysis.overallErrorRate > 5) {
            insights.push("API error rate is above 5%. Investigate failing requests.");
        } else {
            insights.push("API error rate is within the acceptable threshold.");
        }

        if (globalMetrics.averageResponseTime > 1000) {
            insights.push("Average response time is high. Optimize slow API operations.");
        } else {
            insights.push("Average API response time is within 1000 ms.");
        }

        if (globalMetrics.slowRequests > 0) {
            insights.push("Some API requests are taking 1000 ms or longer.");
        } else {
            insights.push("No slow API requests detected.");
        }
    }
        // Determine overall API health
    const healthStatus =
        errorAnalysis.overallErrorRate > 5 ||
        globalMetrics.averageResponseTime > 1000 ||
        globalMetrics.slowRequests > 0
            ? "Warning"
            : "Healthy";

    return {
        overview: {
            totalRequests: globalMetrics.totalRequests,
            successfulRequests: globalMetrics.successfulRequests,
            totalErrors: errorAnalysis.totalErrors,
            averageResponseTime: globalMetrics.averageResponseTime,
            slowRequests: globalMetrics.slowRequests
        },
        healthStatus,
        insights,
        errorAnalysis,
        performanceReport,
        totalEndpoints: endpoints.length,
        generatedAt: new Date().toISOString()
    };
};

// Generate API performance report
const getPerformanceReport = () => {
    const endpoints = getEndpointMetrics();

    // Most frequently accessed endpoints
    const mostAccessedEndpoints = [...endpoints]
        .sort((a, b) => b.totalRequests - a.totalRequests)
        .slice(0, 5);

    // Endpoints with the highest average response time
    const slowestEndpoints = [...endpoints]
        .sort((a, b) => b.averageResponseTime - a.averageResponseTime)
        .slice(0, 5);

    return {
        mostAccessedEndpoints,
        slowestEndpoints
    };
};


module.exports = {
    recordRequest,
    getMetrics,
    getEndpointMetrics,
    getPerformanceReport,
    getErrorRateAnalysis,
    getDashboardSummary
};