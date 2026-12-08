const redisOptions = {
    host: process.env.REDIS_HOST || "127.0.0.1",
    port: Number(process.env.REDIS_PORT) || 6379,
    maxRetriesPerRequest: null,

    retryStrategy(times) {
        return Math.min(times * 500, 5000);
    },

    ...(process.env.REDIS_USERNAME
        ? { username: process.env.REDIS_USERNAME }
        : {}),

    ...(process.env.REDIS_PASSWORD
        ? { password: process.env.REDIS_PASSWORD }
        : {}),

        ...(process.env.REDIS_TLS === true || process.env.REDIS_TLS === "true"
        ? { tls: {} }
        : {})
};

module.exports = redisOptions;