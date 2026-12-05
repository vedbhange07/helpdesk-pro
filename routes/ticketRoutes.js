const express = require("express");
const { body,param,validationResult } = require("express-validator");

const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
    createTicket,
    getMyTickets,
    assignTicket,
    getAssignedTickets,
    updateTicketStatus,
    getTicketById
} = require("../controllers/ticketController");

const router = express.Router();

// Validate incoming request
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
 *   name: Tickets
 *   description: Ticket management APIs
 */

/**
 * @swagger
 * /api/tickets/:
 *   post:
 *     summary: Create a new support ticket
 *     tags: [Tickets]
 *     security:
 *       - BearerAuth: []
 *     description: Customer-only endpoint.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - description
 *             properties:
 *               title:
 *                 type: string
 *                 example: Login problem
 *               description:
 *                 type: string
 *                 example: I cannot log in to my account.
 *               priority:
 *                 type: string
 *                 enum: [low, medium, high, urgent]
 *                 default: medium
  *     responses:
 *       201:
 *         description: Ticket created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TicketResponse'
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Customer role required
 *       500:
 *         description: Internal server error
 */

/**
 * @swagger
 * /api/tickets/my-tickets:
 *   get:
 *     summary: Get tickets created by the logged-in customer
 *     tags: [Tickets]
 *     security:
 *       - BearerAuth: []
 *     description: Customer-only endpoint.
 *     responses:
  *       200:
 *         description: Customer tickets retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TicketListResponse'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Customer role required
 */

/**
 * @swagger
 * /api/tickets/{ticketId}/assign:
 *   put:
 *     summary: Assign a ticket to a support agent
 *     tags: [Tickets]
 *     security:
 *       - BearerAuth: []
 *     description: Admin-only endpoint. The selected user must be an active agent.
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
 *               - agentId
 *             properties:
 *               agentId:
 *                 type: string
 *                 example: 65f123456789abcdef123456
 *     responses:
  *       200:
 *         description: Ticket assigned successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TicketResponse'
 *       400:
 *         description: Invalid agent or validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin role required
 *       404:
 *         description: Ticket not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

/**
 * @swagger
 * /api/tickets/assigned:
 *   get:
 *     summary: Get tickets assigned to the logged-in agent
 *     tags: [Tickets]
 *     security:
 *       - BearerAuth: []
 *     description: Agent-only endpoint.
 *     responses:
  *       200:
 *         description: Assigned tickets retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TicketListResponse'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Agent role required
 */

/**
 * @swagger
 * /api/tickets/{ticketId}:
 *   get:
 *     summary: Get a ticket by ID
 *     tags: [Tickets]
 *     security:
 *       - BearerAuth: []
 *     description: Admins can view any ticket. Customers and agents can only view their own or assigned tickets respectively.
 *     parameters:
 *       - in: path
 *         name: ticketId
 *         required: true
 *         schema:
 *           type: string
 *         description: MongoDB ticket ID
 *     responses:
  *       200:
 *         description: Ticket retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 ticket:
 *                   $ref: '#/components/schemas/Ticket'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
  *       404:
 *         description: Ticket not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

/**
 * @swagger
 * /api/tickets/{ticketId}/status:
 *   patch:
 *     summary: Update ticket status
 *     tags: [Tickets]
 *     security:
 *       - BearerAuth: []
 *     description: Only the assigned agent can update the ticket status.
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
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [in-progress, resolved]
 *                 example: in-progress
 *     responses:
  *       200:
 *         description: Ticket status updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TicketResponse'
 *       400:
 *         description: Invalid status
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Agent role required
 *       404:
 *         description: Ticket not found or not assigned to this agent
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       409:
 *         description: Ticket has already been completed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */


// CREATE TICKET - Customer only
router.post(
    "/",
    protect,
    authorizeRoles("customer"),
    [
        body("title")
            .trim()
            .isLength({ min: 5, max: 100 })
            .withMessage("Title must be between 5 and 100 characters"),

        body("description")
            .trim()
            .isLength({ min: 10, max: 2000 })
            .withMessage("Description must be between 10 and 2000 characters"),

        body("priority")
            .optional()
            .isIn(["low", "medium", "high", "urgent"])
            .withMessage("Invalid ticket priority")
    ],
    validateRequest,
    createTicket
);

// GET MY TICKETS - Customer only
router.get(
    "/my-tickets",
    protect,
    authorizeRoles("customer"),
    getMyTickets
);

// ASSIGN TICKET - ADMIN ONLY
router.put(
    "/:ticketId/assign",
    protect,
    authorizeRoles("admin"),
    [
        param("ticketId")
            .isMongoId()
            .withMessage("Invalid ticket ID"),

        body("agentId")
            .isMongoId()
            .withMessage("Valid agent ID is required")
    ],
    validateRequest,
    assignTicket
);
router.get(
    "/assigned",
    protect,
    authorizeRoles("agent"),
    getAssignedTickets
);
// GET SINGLE TICKET - ADMIN, AGENT, CUSTOMER
router.get(
    "/:ticketId",
    protect,
    authorizeRoles("admin", "agent", "customer"),
    [
        param("ticketId")
            .isMongoId()
            .withMessage("Invalid ticket ID")
    ],
    validateRequest,
    getTicketById
);
router.patch(
    "/:ticketId/status",
    protect,
    authorizeRoles("agent"),
    [
        param("ticketId")
            .isMongoId()
            .withMessage("Invalid ticket ID"),

        body("status")
            .isIn(["in-progress", "resolved"])
            .withMessage("Status must be in-progress or resolved")
    ],
    validateRequest,
    updateTicketStatus
);


module.exports = router;