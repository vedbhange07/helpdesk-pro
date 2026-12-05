const express = require("express");
const {
    body,
    param,
    validationResult
} = require("express-validator");

const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
    sendMessage,
    getMessages
} = require("../controllers/messageController");

const router = express.Router();

// VALIDATION MIDDLEWARE
const validateRequest = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            errors: errors.array().map(error => ({
                field: error.path,
                message: error.msg
            }))
        });
    }

    next();
};

/**
 * @swagger
 * tags:
 *   name: Messages
 *   description: Ticket conversation and messaging APIs
 */

/**
 * @swagger
 * /api/tickets/{ticketId}/messages:
 *   post:
 *     summary: Send a message on a ticket
 *     tags: [Messages]
 *     security:
 *       - BearerAuth: []
 *     description: Customers, agents and admins can send messages if they have access to the ticket.
 *     parameters:
 *       - in: path
 *         name: ticketId
 *         required: true
 *         schema:
 *           type: string
 *         description: MongoDB ticket ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - message
 *             properties:
 *               message:
 *                 type: string
 *                 example: Hello, I need help with my ticket.
 *     responses:
  *       201:
 *         description: Message sent successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MessageResponse'
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: You cannot access this ticket
 *       404:
 *         description: Ticket not found
 *       409:
 *         description: Cannot send messages to a closed ticket
 *       500:
 *         description: Internal server error
 */

/**
 * @swagger
 * /api/tickets/{ticketId}/messages:
 *   get:
 *     summary: Get ticket conversation
 *     tags: [Messages]
 *     security:
 *       - BearerAuth: []
 *     description: Retrieve all messages for a ticket in chronological order. User must have access to the ticket.
 *     parameters:
 *       - in: path
 *         name: ticketId
 *         required: true
 *         schema:
 *           type: string
 *         description: MongoDB ticket ID
 *     responses:
  *       200:
 *         description: Conversation retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MessageListResponse'
 *       400:
 *         description: Invalid ticket ID
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: You cannot access this ticket
 *       404:
 *         description: Ticket not found
 *       500:
 *         description: Internal server error
 */


// SEND MESSAGE
router.post(
    "/:ticketId/messages",
    protect,
    authorizeRoles("customer", "agent", "admin"),
    [
        param("ticketId")
            .isMongoId()
            .withMessage("Invalid ticket ID"),

        body("message")
            .isString()
            .trim()
            .isLength({ min: 1, max: 2000 })
            .withMessage("Message must be between 1 and 2000 characters")
    ],
    validateRequest,
    sendMessage
);

// GET CONVERSATION
router.get(
    "/:ticketId/messages",
    protect,
    authorizeRoles("customer", "agent", "admin"),
    [
        param("ticketId")
            .isMongoId()
            .withMessage("Invalid ticket ID")
    ],
    validateRequest,
    getMessages
);

module.exports = router;