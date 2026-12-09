
# HelpDesk Pro - Production Deployment Guide

## 1. Project Overview

HelpDesk Pro is a Node.js customer support and ticket management application.

### Technology Stack

- Node.js
- Express.js
- MongoDB
- Redis / Memurai
- Socket.IO
- BullMQ
- JWT Authentication
- Winston Logging
- Swagger API Documentation

## 2. Production Prerequisites

Install and configure:

- Node.js 24 or a compatible supported LTS release
- MongoDB 7 or compatible version
- Redis-compatible server
- npm

Ensure MongoDB and Redis are accessible from the application server.

## 3. Environment Configuration

Create a `.env` file in the project root.

Configure these variables:

```env
NODE_ENV=production
PORT=5000

MONGO_URI=mongodb://127.0.0.1:27017/helpdeskpro

JWT_SECRET=replace_with_a_secure_random_secret_of_at_least_32_characters
JWT_EXPIRES_IN=1d

REDIS_HOST=127.0.0.1
REDIS_PORT=6379

REDIS_USERNAME=
REDIS_PASSWORD=
REDIS_TLS=false

CLIENT_URL=https://your-frontend-domain.com

SWAGGER_SERVER_URL=https://your-api-domain.com
```

Never commit `.env` to Git.

Use a unique, randomly generated JWT secret in production.

Use database authentication and TLS where supported by your hosting environment.

## 4. Install Dependencies

From the project root:

```bash
npm ci --omit=dev
```

## 5. Start Required Services

Start MongoDB and Redis before starting the application.

Verify MongoDB:

```bash
mongosh --eval "db.adminCommand('ping')"
```

Verify Redis connectivity using the configured Redis client or Redis CLI:

```bash
node -e "require('dotenv').config(); const redis = require('./config/redis'); redis.ping().then(r => { console.log('Redis:', r); return redis.quit(); }).catch(e => { console.error(e.message); process.exitCode = 1; redis.disconnect(); });"
```

Expected Redis response:

```text
Redis: PONG
```

## 6. Run Automated Tests

```bash
npm test -- --runInBand
```

Ensure all tests pass before deployment.

## 7. Start the Production Application

```bash
npm start
```

The application starts through `server.js`.

MongoDB and the notification worker are initialized before the HTTP server begins listening.

## 8. Verify Application Health

Open:

```text
http://localhost:5000/api/health
```

Expected response:

- HTTP 200
- System status: healthy
- MongoDB: connected
- Redis: connected
- Notification worker: running

## 9. API Documentation

Swagger UI:

```text
http://localhost:5000/api-docs
```

For production, use the configured `SWAGGER_SERVER_URL`.

## 10. Logging

Application logs are managed through Winston.

Log files are stored in:

```text
logs/
```

Daily log rotation and retention are configured in the logger.

Do not commit production logs to Git.

## 11. Graceful Shutdown

The application handles:

- SIGINT
- SIGTERM

Shutdown closes:

1. HTTP and Socket.IO servers
2. Notification worker
3. BullMQ notification queue
4. MongoDB connection
5. Redis connection

## 12. Docker Deployment

The repository includes:

- Dockerfile
- docker-compose.yml

Docker deployment requires a compatible Docker Engine and Docker Compose installation.

If Docker is unavailable, deploy using locally installed Node.js, MongoDB and Redis-compatible services.

## 13. Production Security Checklist

- [ ] Use a strong JWT secret.
- [ ] Use production database credentials.
- [ ] Restrict MongoDB network access.
- [ ] Restrict Redis network access.
- [ ] Configure HTTPS.
- [ ] Configure allowed frontend origins.
- [ ] Keep `.env` private.
- [ ] Keep dependencies updated.
- [ ] Verify API health before releasing.
- [ ] Monitor application logs.
- [ ] Configure database backups.
