# HelpDesk Pro – Real-Time Customer Support and Ticket Management System

A backend REST API for managing customer support tickets, assigning tickets to agents, handling notifications, and monitoring system activity.

**Live API:** https://helpdesk-pro-gxzn.onrender.com
**API Documentation:** https://helpdesk-pro-gxzn.onrender.com/api-docs/
**GitHub Repository:** https://github.com/vedbhange07/helpdesk-pro

## Overview

HelpDesk Pro is a backend application designed to simplify customer support operations. Customers can create and track support tickets, administrators can assign tickets to active agents, and agents can manage the tickets assigned to them.

The system includes JWT authentication, role-based access control, real-time communication, background notification processing, monitoring endpoints, and API documentation.

## Key Features

- **Authentication:** User registration, login, and protected profile access using JWT.
- **Role-Based Access Control:** Separate permissions for Admin, Agent, and Customer roles.
- **Ticket Management:** Create, retrieve, and manage support tickets.
- **Ticket Assignment:** Admins can assign tickets to active agents.
- **Agent Workflow:** Agents can view assigned tickets and update their status.
- **Real-Time Communication:** Socket.IO integration.
- **Background Jobs:** BullMQ and Redis-based notification processing.
- **Notifications:** Notification retrieval and management.
- **Queue Management:** Monitor notification jobs and queue statistics.
- **Monitoring:** Health checks, performance metrics, and dashboard statistics.
- **API Documentation:** Swagger UI documentation.
- **Logging:** Winston-based application logging with daily log rotation.

## Technology Stack

| Category | Technologies |
|---|---|
| Runtime | Node.js |
| Backend | Express.js 5 |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs |
| Real-Time Communication | Socket.IO |
| Background Processing | BullMQ, Redis, ioredis |
| Validation | Joi, express-validator |
| Security | Helmet, CORS, express-rate-limit, express-mongo-sanitize |
| API Documentation | Swagger, swagger-jsdoc |
| Logging | Winston, winston-daily-rotate-file |
| Testing | Jest, Supertest, MongoDB Memory Server |
| Deployment | Render, MongoDB Atlas, Upstash Redis |

## User Roles

### Admin
- Manage ticket assignments.
- Assign tickets to active agents.
- Access administrative functionality.

### Agent
- View tickets assigned to them.
- Update the status of assigned tickets.
- Work on customer support requests.

### Customer
- Register and log in.
- Create support tickets.
- View their own tickets.

Public registration creates customer accounts. Privileged roles are not assigned through public registration.

## API Endpoints

Base URL:

```text
https://helpdesk-pro-gxzn.onrender.com/api/v1
```

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a customer |
| POST | `/auth/login` | Log in |
| GET | `/auth/me` | Get authenticated user profile |

### Tickets

| Method | Endpoint | Description |
|---|---|---|
| POST | `/tickets` | Create a ticket |
| GET | `/tickets/my-tickets` | Get customer's tickets |
| GET | `/tickets/assigned` | Get tickets assigned to an agent |
| GET | `/tickets/:ticketId` | Get ticket details |
| PUT | `/tickets/:ticketId/assign` | Assign a ticket to an agent |
| PATCH | `/tickets/:ticketId/status` | Update assigned ticket status |

### Additional Modules

The API also includes routes for:

- Messages
- Notifications
- Notification queue management
- Role-based access
- Health checks
- Monitoring and performance statistics

For request details and available responses, visit the [Swagger API Documentation](https://helpdesk-pro-gxzn.onrender.com/api-docs/).

The application also supports legacy `/api` routes.

## Security

Security measures implemented in the project include:

- Password hashing using bcryptjs.
- JWT-based authentication.
- Role-based authorization.
- Request validation.
- CORS origin allowlisting.
- Helmet security headers.
- Rate limiting.
- MongoDB query sanitization.
- Restricted database network access.
- TLS-enabled Redis connection in production.
- Centralized error handling.
- Request ID tracking and application logging.

## Project Structure

```text
helpdesk-pro/
│
├── config/
│   ├── env.js
│   └── redisOptions.js
│
├── controllers/
├── middleware/
├── models/
├── queues/
├── routes/
│   └── v1/
├── services/
├── sockets/
├── tests/
├── utils/
├── workers/
│
├── .github/
├── app.js
├── server.js
├── backupServer.js
├── Dockerfile
├── docker-compose.yml
├── DEPLOYMENT.md
├── package.json
└── README.md
```

## Installation and Local Setup

### Prerequisites

- Node.js
- npm
- MongoDB
- Redis

### 1. Clone the repository

```bash
git clone https://github.com/vedbhange07/helpdesk-pro.git
```

### 2. Navigate to the project

```bash
cd helpdesk-pro
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the project root.

Add the required configuration using your own local values:

```env
NODE_ENV=development
PORT=5000

MONGO_URI=your_mongodb_connection_string

JWT_SECRET=your_secure_secret_at_least_32_characters
JWT_EXPIRES_IN=1d

REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_USERNAME=
REDIS_PASSWORD=
REDIS_TLS=false

CLIENT_URL=http://localhost:5173
SWAGGER_SERVER_URL=http://localhost:5000
```

Do not commit your `.env` file or expose credentials in public repositories.

### 5. Start the application

Development mode:

```bash
npm run dev
```

Production mode:

```bash
npm start
```

The API runs on:

```text
http://localhost:5000
```

Swagger documentation:

```text
http://localhost:5000/api-docs/
```

## Testing

The project uses Jest and Supertest for automated testing.

Run the test suite:

```bash
npm test
```

Latest verified test results:

- **Test Suites:** 28 passed
- **Tests:** 257 passed
- **Failed Tests:** 0

## Production Deployment

HelpDesk Pro is deployed using:

- **Application Hosting:** Render
- **Database:** MongoDB Atlas
- **Redis Hosting:** Upstash Redis

Production health endpoint:

https://helpdesk-pro-gxzn.onrender.com/api/health

Deployment configuration and environment requirements are documented in [DEPLOYMENT.md](DEPLOYMENT.md).

## Future Enhancements

- Frontend customer and admin dashboard.
- Advanced analytics and reporting.
- Additional notification channels.
- Expanded monitoring capabilities.

## Author

**Vedant Bhange**

GitHub: https://github.com/vedbhange07

---

If you find this project useful, consider giving the repository a star.
