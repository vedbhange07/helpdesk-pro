const { randomUUID } = require("crypto");

const requestId = (req, res, next) => {
    const id = randomUUID();

    req.id = id;

    res.setHeader("X-Request-ID", id);

    next();
};

module.exports = requestId;