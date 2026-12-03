const Ticket = require("../models/Ticket");
const User = require("../models/User");
const createNotification = require("../services/notificationService");

// CREATE TICKET
const createTicket = async (req, res) => {
    try {
        const { title, description, priority } = req.body;

        const ticket = await Ticket.create({
            title,
            description,

            // Customer ID comes from authenticated user
            customer: req.user._id,

            priority: priority || "medium"
        });

        return res.status(201).json({
            success: true,
            message: "Ticket created successfully",
            ticket
        });

    } catch (error) {
        console.error("Create ticket error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

// GET CUSTOMER'S TICKETS
const getMyTickets = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = 10;
        const skip = (page - 1) * limit;

        const tickets = await Ticket.find({
            customer: req.user._id
        })
            .select("title description customer assignedAgent priority status createdAt updatedAt")
            .populate("customer", "name email")
            .populate("assignedAgent", "name email")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean();

        const totalTickets = await Ticket.countDocuments({
            customer: req.user._id
        });

        return res.status(200).json({
            success: true,
            count: tickets.length,
            totalTickets,
            currentPage: page,
            totalPages: Math.ceil(totalTickets / limit),
            hasNextPage: page < Math.ceil(totalTickets / limit),
            hasPrevPage: page > 1,
            tickets
        });

    } catch (error) {
        console.error("Get tickets error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};
// ASSIGN TICKET TO AGENT (ADMIN ONLY)
const assignTicket = async (req, res) => {
    try {
        const { agentId } = req.body;
        const { ticketId } = req.params;

        // Check whether the selected user is an active agent
        const agent = await User.findOne({
            _id: agentId,
            role: "agent",
            isActive: true
        }).select("_id name email role");

        if (!agent) {
            return res.status(400).json({
                success: false,
                message: "Selected user is not an active support agent"
            });
        }

        // Find the ticket
        const ticket = await Ticket.findById(ticketId);

        if (!ticket) {
            return res.status(404).json({
                success: false,
                message: "Ticket not found"
            });
        }

        // Assign agent
        ticket.assignedAgent = agent._id;

        await ticket.save();
        const io = req.app.get("io");

        await createNotification({
            recipient: ticket.assignedAgent,
            sender: req.user._id,
            ticket: ticket._id,
            type: "ticket_assigned",
            message: `A new ticket has been assigned to you: ${ticket.title}`
           
        });

        // Return populated information
        await ticket.populate("customer", "name email");
        await ticket.populate("assignedAgent", "name email");

        return res.status(200).json({
            success: true,
            message: "Ticket assigned successfully",
            ticket
        });

    } catch (error) {
        console.error("Assign ticket error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};
// GET TICKETS ASSIGNED TO LOGGED-IN AGENT
const getAssignedTickets = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = 10;
        const skip = (page - 1) * limit;
        const tickets = await Ticket.find({
    assignedAgent: req.user._id
})
    .select("title description customer assignedAgent priority status createdAt updatedAt")
    .populate("customer", "name email")
    .populate("assignedAgent", "name email")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();
        const totalTickets = await Ticket.countDocuments({
        assignedAgent: req.user._id
    });

       return res.status(200).json({
    success: true,
    count: tickets.length,
    totalTickets,
    currentPage: page,
    totalPages: Math.ceil(totalTickets / limit),
    hasNextPage: page < Math.ceil(totalTickets / limit),
    hasPrevPage: page > 1,
    tickets
});

    } catch (error) {
        console.error("Get assigned tickets error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};
// UPDATE TICKET STATUS - ASSIGNED AGENT ONLY
const updateTicketStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const { ticketId } = req.params;

        // Find ticket assigned to this logged-in agent
        const ticket = await Ticket.findOne({
            _id: ticketId,
            assignedAgent: req.user._id
        });

        if (!ticket) {
            return res.status(404).json({
                success: false,
                message: "Ticket not found or not assigned to you"
            });
        }

        // Prevent changes to completed tickets
        if (["resolved", "closed"].includes(ticket.status)) {
            return res.status(409).json({
                success: false,
                message: "This ticket has already been completed"
            });
        }

        ticket.status = status;

        await ticket.save();
        const io = req.app.get("io");

        await createNotification({
            recipient: ticket.customer,
            sender: req.user._id,
            ticket: ticket._id,
            type: "status_changed",
            message: `Your ticket status changed to ${ticket.status}`
           
        });

        await ticket.populate("customer", "name email");
        await ticket.populate("assignedAgent", "name email");

        return res.status(200).json({
            success: true,
            message: "Ticket status updated successfully",
            ticket
        });

    } catch (error) {
        console.error("Update ticket status error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};
// GET SINGLE TICKET BY ID
const getTicketById = async (req, res) => {
    try {
        const { ticketId } = req.params;

        // Base ticket search
        const filter = {
            _id: ticketId
        };

        // Customers can only see their own tickets
        if (req.user.role === "customer") {
            filter.customer = req.user._id;
        }

        // Agents can only see tickets assigned to them
        else if (req.user.role === "agent") {
            filter.assignedAgent = req.user._id;
        }

        // Admin can view any ticket

        const ticket = await Ticket.findOne(filter)
            .populate("customer", "name email")
            .populate("assignedAgent", "name email");

        if (!ticket) {
            return res.status(404).json({
                success: false,
                message: "Ticket not found"
            });
        }

        return res.status(200).json({
            success: true,
            ticket
        });

    } catch (error) {
        console.error("Get ticket error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

module.exports = {
    createTicket,
    getMyTickets,
    assignTicket,
    getAssignedTickets,
    updateTicketStatus,
    getTicketById
};