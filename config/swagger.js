const swaggerJsdoc = require("swagger-jsdoc");

const options = {
    definition: {
        openapi: "3.0.0",

        info: {
            title: "HelpDesk Pro API",
            version: "1.0.0",
            description:
                "API documentation for HelpDesk Pro - Real-Time Customer Support and Ticket Management System"
        },

        servers: [
    {
        url: process.env.SWAGGER_SERVER_URL || "http://localhost:5000",
        description: "API Server"
    }
],
        components: {
            securitySchemes: {
                BearerAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT",
                    description: "Enter your JWT token"
                }
            },
            schemas: {
    User: {
        type: "object",
        properties: {
            id: {
                type: "string",
                example: "65f123456789abcdef123456"
            },
            name: {
                type: "string",
                example: "Vedant"
            },
            email: {
                type: "string",
                format: "email",
                example: "vedant@example.com"
            },
            role: {
                type: "string",
                enum: ["admin", "agent", "customer"],
                example: "customer"
            }
        }
    },

    AuthResponse: {
        type: "object",
        properties: {
            success: {
                type: "boolean",
                example: true
            },
            message: {
                type: "string",
                example: "Login successful"
            },
            token: {
                type: "string",
                example: "your_jwt_token"
            },
            user: {
                $ref: "#/components/schemas/User"
            }
        }
    },

       ProfileResponse: {
        type: "object",
        properties: {
            success: {
                type: "boolean",
                example: true
            },
            user: {
                $ref: "#/components/schemas/User"
            }
        }
    },

    ErrorResponse: {
        type: "object",
        properties: {
            success: {
                type: "boolean",
                example: false
            },
            message: {
                type: "string",
                example: "Internal server error"
            }
        }
                },
    Ticket: {
    type: "object",
    properties: {
        _id: {
            type: "string",
            example: "65f123456789abcdef123456"
        },
        title: {
            type: "string",
            example: "Login problem"
        },
        description: {
            type: "string",
            example: "I cannot log in to my account."
        },
        customer: {
            type: "string",
            example: "65f123456789abcdef123456"
        },
        assignedAgent: {
            type: "string",
            nullable: true,
            example: null
        },
        priority: {
            type: "string",
            enum: ["low", "medium", "high", "urgent"],
            example: "medium"
        },
        status: {
            type: "string",
            enum: ["open", "in-progress", "resolved", "closed"],
            example: "open"
        },
        createdAt: {
            type: "string",
            format: "date-time"
        },
        updatedAt: {
            type: "string",
            format: "date-time"
        }
    }
                },
    TicketResponse: {
    type: "object",
    properties: {
        success: {
            type: "boolean",
            example: true
        },
        message: {
            type: "string",
            example: "Ticket created successfully"
        },
        ticket: {
            $ref: "#/components/schemas/Ticket"
        }
    }
},
TicketListResponse: {
    type: "object",
    properties: {
        success: {
            type: "boolean",
            example: true
        },
        count: {
            type: "integer",
            example: 10
        },
        totalTickets: {
            type: "integer",
            example: 25
        },
        currentPage: {
            type: "integer",
            example: 1
        },
        totalPages: {
            type: "integer",
            example: 3
        },
        hasNextPage: {
            type: "boolean",
            example: true
        },
        hasPrevPage: {
            type: "boolean",
            example: false
        },
        tickets: {
            type: "array",
            items: {
                $ref: "#/components/schemas/Ticket"
            }
        }
    }
                },
Message: {
    type: "object",
    properties: {
        _id: {
            type: "string",
            example: "65f123456789abcdef123456"
        },
        ticket: {
            type: "string",
            example: "65f123456789abcdef123456"
        },
        sender: {
            $ref: "#/components/schemas/User"
        },
        message: {
            type: "string",
            example: "Hello, I need help with my ticket."
        },
        createdAt: {
            type: "string",
            format: "date-time"
        },
        updatedAt: {
            type: "string",
            format: "date-time"
        }
    }
},

MessageResponse: {
    type: "object",
    properties: {
        success: {
            type: "boolean",
            example: true
        },
        message: {
            type: "string",
            example: "Message sent successfully"
        },
        data: {
            $ref: "#/components/schemas/Message"
        }
    }
},

MessageListResponse: {
    type: "object",
    properties: {
        success: {
            type: "boolean",
            example: true
        },
        count: {
            type: "integer",
            example: 2
        },
        messages: {
            type: "array",
            items: {
                $ref: "#/components/schemas/Message"
            }
        }
    }
                },
Notification: {
    type: "object",
    properties: {
        _id: {
            type: "string",
            example: "65f123456789abcdef123456"
        },
        recipient: {
            type: "string",
            example: "65f123456789abcdef123456"
        },
        sender: {
            type: "object",
            nullable: true,
            properties: {
                _id: { type: "string" },
                name: { type: "string", example: "Vedant" },
                email: { type: "string", format: "email" }
            }
        },
        ticket: {
            type: "object",
            nullable: true,
            properties: {
                _id: { type: "string" },
                title: { type: "string", example: "Login problem" },
                status: {
                    type: "string",
                    enum: ["open", "in-progress", "resolved", "closed"]
                }
            }
        },
        type: {
            type: "string",
            enum: ["ticket_assigned", "new_message", "status_changed"]
        },
        message: {
            type: "string",
            example: "New message on ticket: Login problem"
        },
        isRead: {
            type: "boolean",
            example: false
        },
        createdAt: {
            type: "string",
            format: "date-time"
        },
        updatedAt: {
            type: "string",
            format: "date-time"
        }
    }
},

NotificationListResponse: {
    type: "object",
    properties: {
        success: { type: "boolean", example: true },
        count: { type: "integer", example: 10 },
        unreadCount: { type: "integer", example: 3 },
        totalNotifications: { type: "integer", example: 25 },
        currentPage: { type: "integer", example: 1 },
        totalPages: { type: "integer", example: 3 },
        hasNextPage: { type: "boolean", example: true },
        hasPrevPage: { type: "boolean", example: false },
        notifications: {
            type: "array",
            items: {
                $ref: "#/components/schemas/Notification"
            }
        }
    }
},

NotificationResponse: {
    type: "object",
    properties: {
        success: { type: "boolean", example: true },
        message: {
            type: "string",
            example: "Notification marked as read"
        },
        notification: {
            $ref: "#/components/schemas/Notification"
        }
    }
                },
MarkAllNotificationsResponse: {
    type: "object",
    properties: {
        success: {
            type: "boolean",
            example: true
        },
        message: {
            type: "string",
            example: "All notifications marked as read"
        },
        modifiedCount: {
            type: "integer",
            example: 5
        }
    }
                },
QueueStatsResponse: {
    type: "object",
    properties: {
        success: { type: "boolean", example: true },
        queue: { type: "string", example: "notificationQueue" },
        isPaused: { type: "boolean", example: false },
        stats: {
            type: "object",
            properties: {
                waiting: { type: "integer", example: 2 },
                active: { type: "integer", example: 1 },
                completed: { type: "integer", example: 50 },
                failed: { type: "integer", example: 3 },
                delayed: { type: "integer", example: 0 },
                paused: { type: "integer", example: 0 }
            }
        }
    }
},

QueueJob: {
    type: "object",
    properties: {
        id: { type: "string", example: "123" },
        name: { type: "string", example: "sendNotification" },
        data: {
            type: "object",
            additionalProperties: true
        },
        attemptsMade: { type: "integer", example: 1 },
        timestamp: { type: "integer", format: "int64" },
        processedOn: {
            type: "integer",
            format: "int64",
            nullable: true
        },
        finishedOn: {
            type: "integer",
            format: "int64",
            nullable: true
        },
        failedReason: {
            type: "string",
            nullable: true
        },
        state: {
            type: "string",
            enum: ["waiting", "active", "completed", "failed", "delayed", "paused"]
        }
    }
},

QueueJobsResponse: {
    type: "object",
    properties: {
        success: { type: "boolean", example: true },
        state: {
            type: "string",
            enum: ["waiting", "active", "completed", "failed", "delayed"]
        },
        pagination: {
            type: "object",
            properties: {
                page: { type: "integer", example: 1 },
                limit: { type: "integer", example: 10 },
                total: { type: "integer", example: 25 },
                totalPages: { type: "integer", example: 3 }
            }
        },
        jobs: {
            type: "array",
            items: {
                $ref: "#/components/schemas/QueueJob"
            }
        }
    }
},

QueueJobDetailsResponse: {
    type: "object",
    properties: {
        success: { type: "boolean", example: true },
        job: {
            allOf: [
                { $ref: "#/components/schemas/QueueJob" },
                {
                    type: "object",
                    properties: {
                        maxAttempts: { type: "integer", example: 5 },
                        returnValue: {
                            nullable: true,
                            description: "Result returned by the completed job"
                        },
                        stacktrace: {
                            type: "array",
                            items: { type: "string" }
                        }
                    }
                }
            ]
        }
    }
},

QueueActionResponse: {
    type: "object",
    properties: {
        success: { type: "boolean", example: true },
        message: { type: "string", example: "Job removed successfully" },
        jobId: { type: "string", example: "123" }
    }
                },
HealthResponse: {
    type: "object",
    properties: {
        success: {
            type: "boolean",
            example: true
        },
        message: {
            type: "string",
            example: "System health check completed"
        },
        data: {
            type: "object",
            properties: {
                status: {
                    type: "string",
                    enum: ["healthy", "unhealthy"],
                    example: "healthy"
                },
                timestamp: {
                    type: "string",
                    format: "date-time"
                },
                services: {
                    type: "object",
                    properties: {
                        mongodb: {
                            type: "object",
                            properties: {
                                status: {
                                    type: "string",
                                    enum: ["connected", "disconnected"]
                                }
                            }
                        },
                        redis: {
                            type: "object",
                            properties: {
                                status: {
                                    type: "string",
                                    enum: ["connected", "disconnected", "unhealthy"]
                                },
                                message: {
                                    type: "string"
                                }
                            }
                        },
                        notificationWorker: {
                            type: "object",
                            properties: {
                                status: {
                                    type: "string",
                                    enum: ["running", "stopped", "not_initialized"]
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
}
        }
    },

    apis: [
    "./routes/*.js",
    "./app.js"
]
};

const swaggerSpec = swaggerJsdoc(options);

// Generate API v1 documentation from existing API paths
const versionedPaths = {};

for (const [path, methods] of Object.entries(swaggerSpec.paths)) {
    if (path.startsWith("/api/")) {
        versionedPaths[path.replace("/api/", "/api/v1/")] = methods;
    }
}

// Add versioned endpoints while preserving legacy endpoints
swaggerSpec.paths = {
    ...swaggerSpec.paths,
    ...versionedPaths
};

module.exports = swaggerSpec;