const express = require("express");

const {
    getHealthStatus
} = require("../controllers/healthController");

const router = express.Router();

// System health check
router.get("/", getHealthStatus);

module.exports = router;