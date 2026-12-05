const express = require("express");

const router = express.Router();

// Import API route modules
const authRoutes = require("../authRoutes");
const roleRoutes = require("../roleRoutes");
const ticketRoutes = require("../ticketRoutes");
const messageRoutes = require("../messageRoutes");
const notificationRoutes = require("../notificationRoutes");
const queueRoutes = require("../queueRoutes");
const healthRoutes = require("../healthRoutes");
const monitoringRoutes = require("../monitoringRoutes");

// Version 1 API routes
router.use("/auth", authRoutes);
router.use("/roles", roleRoutes);
router.use("/tickets", ticketRoutes);
router.use("/tickets", messageRoutes);
router.use("/notifications", notificationRoutes);
router.use("/admin/queues", queueRoutes);
router.use("/health", healthRoutes);
router.use("/monitoring", monitoringRoutes);

module.exports = router;