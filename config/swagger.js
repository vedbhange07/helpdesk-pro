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
                url: "http://localhost:5000",
                description: "Local Development Server"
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
            }
        }
    },

    apis: [
    "./routes/*.js",
    "./app.js"
]
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;