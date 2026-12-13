
# HelpDesk Pro - Production Deployment and Release Guide

## 1. Project Overview

HelpDesk Pro is a Node.js customer support and ticket management application.

### Technology Stack

- Node.js 24
- Express.js
- MongoDB / Mongoose
- Redis / Memurai
- Socket.IO
- BullMQ
- JWT Authentication
- Winston Logging
- Swagger API Documentation
- Jest and Supertest

## 2. Production Prerequisites

Install and configure:

- Node.js 24 (latest available patch release)
- MongoDB 7 or compatible version
- Redis-compatible server
- npm
- HTTPS-enabled hosting environment

Ensure MongoDB and Redis are accessible from the application server.

## 3. Environment Configuration

Create a `.env` file in the project root.

Configure:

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

Important:

- Generate a unique, cryptographically secure JWT secret.
- Never commit `.env` to Git.
- Use database authentication.
- Restrict database and Redis network access.
- Use TLS for external database and Redis connections where supported.
- Configure the actual frontend and API domains before public deployment.
- Store production secrets in your hosting provider's secret manager when available.

## 4. Install Dependencies

From the project root:

```bash
npm ci --omit=dev
```

For development and testing environments:

```bash
npm ci
```

## 5. Start Required Services

Start MongoDB and Redis before starting the application.

Verify MongoDB:

```bash
mongosh --eval "db.adminCommand('ping')"
```

Verify Redis:

```bash
node -e "require('dotenv').config(); const redis = require('./config/redis'); redis.ping().then(r => { console.log('Redis:', r); return redis.quit(); }).catch(e => { console.error(e.message); process.exitCode = 1; redis.disconnect(); });"
```

Expected:

```text
Redis: PONG
```

## 6. Run Automated Tests

Before deployment:

```bash
npm ci
npm test -- --runInBand
```

All tests must pass before release.

## 7. Production Startup

Install production dependencies and start the application:

```bash
npm ci --omit=dev
npm start
```

The application starts through `server.js`.

MongoDB and the notification worker are initialized before the HTTP server begins listening.

Use a process manager or hosting platform that can restart the application after unexpected failures.

## 8. HTTPS and Reverse Proxy

Production traffic should use HTTPS.

A typical production architecture is:

```text
Client Browser
      |
      | HTTPS
      v
Reverse Proxy / Hosting Platform
      |
      | Internal HTTP
      v
Node.js Application
      |
      +------ MongoDB
      |
      +------ Redis
```

Configure TLS certificates at the hosting platform or reverse proxy.

Only trust forwarded proxy headers when the application is behind a correctly configured trusted proxy.

Do not expose MongoDB or Redis directly to the public internet.

## 9. Hosting Configuration

When deploying to a hosting provider:

1. Connect the GitHub repository.
2. Select the `main` branch.
3. Configure the required production environment variables.
4. Install dependencies using `npm ci --omit=dev`.
5. Configure the start command as `npm start`.
6. Configure the application port using the hosting provider's assigned port when required.
7. Configure MongoDB and Redis connectivity.
8. Configure HTTPS and the frontend CORS origin.
9. Configure health-check path as `/api/health`.
10. Review application logs after deployment.

The hosting environment must support persistent background workers and Socket.IO connections.

### Production Environment Used by HelpDesk Pro

The current production deployment uses the following services:

- **Application hosting:** Render Web Service.
- **Source repository:** GitHub, `main` branch.
- **Database:** MongoDB Atlas, production database `helpdeskpro`.
- **Redis:** Upstash Redis with TLS enabled.
- **Application start command:** `npm start`.
- **Health-check endpoint:** `/api/health`.

#### Production environment variables

Configure these variables in the Render Environment settings. Never commit their values or share credentials in documentation.

- `NODE_ENV`
- `MONGO_URI`
- `REDIS_HOST`
- `REDIS_PORT`
- `REDIS_USERNAME`
- `REDIS_PASSWORD`
- `REDIS_TLS`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`
- `CLIENT_URL`
- `SWAGGER_SERVER_URL`

#### MongoDB Atlas network access

- Allow the outbound IP ranges displayed for the deployed Render service.
- Keep all required Render outbound ranges in the Atlas IP Access List.
- Do not use `0.0.0.0/0` as a permanent network access rule.
- If Render outbound ranges change, update the Atlas IP Access List and verify production connectivity before removing old entries.

#### Production verification

After deployment or network configuration changes:

1. Check the Render deployment logs for errors.
2. Open `/api/health` and verify MongoDB, Redis, and the notification worker are healthy.
3. Confirm the API responds with HTTP `200 OK`.
4. Never expose production credentials in logs, screenshots, source control, or documentation.

## 10. Health Verification

Check:

```text
https://your-api-domain.com/api/health
```

Versioned health endpoint:

```text
https://your-api-domain.com/api/v1/health
```

Expected:

- HTTP 200
- System status: healthy
- MongoDB: connected
- Redis: connected
- Notification worker: running

If a dependency is unavailable, investigate the health response and application logs.

## 11. API Documentation

Swagger UI:

```text
https://your-api-domain.com/api-docs
```

Set `SWAGGER_SERVER_URL` to the actual public API URL.

Review API documentation before releasing changes.

## 12. CORS Configuration

Set `CLIENT_URL` to the exact frontend origin.

For example:

```env
CLIENT_URL=https://your-frontend-domain.com
```

Multiple frontend origins can be comma-separated.

Verify:

- Approved frontend origins receive the appropriate CORS headers.
- Unapproved origins are rejected with HTTP 403.
- Credentials are enabled only for trusted origins.

CORS is not a replacement for authentication or authorization.

## 13. Logging and Monitoring

Application logs are managed through Winston.

Log files are stored in:

```text
logs/
```

Daily log rotation and retention are configured in the logger.

Monitor:

- Application startup and shutdown
- MongoDB connectivity
- Redis connectivity
- Notification worker status
- HTTP errors
- Queue failures
- Unexpected restarts

Do not commit production logs to Git.

## 14. Database Backup and Restore

Configure automated MongoDB backups using your hosting provider or MongoDB backup tooling.

Example backup:
Set `MONGO_BACKUP_URI` and `MONGO_RESTORE_URI` securely in the shell environment before running these Bash examples. Do not commit database credentials to Git.

```bash
mongodump --uri="$MONGO_BACKUP_URI" --out="./backup"
```

Example restore:

```bash
mongorestore --uri="$MONGO_RESTORE_URI" ./backup
```

Protect backup files because they may contain customer information.

Test restoration periodically in a separate environment.

Do not use production backup restoration as an unverified deployment step.

## 15. Graceful Shutdown

The application handles:

- SIGINT
- SIGTERM

Shutdown closes:

1. HTTP and Socket.IO servers
2. Notification worker
3. BullMQ notification queue
4. MongoDB connection
5. Redis connection

Allow sufficient shutdown time in the hosting platform before forced termination.

## 16. Rollback Procedure

If a release causes production failures:

1. Stop or roll back the affected release using the hosting platform.
2. Redeploy the previous stable Git commit.
3. Verify environment variables.
4. Check MongoDB and Redis connectivity.
5. Verify `/api/health`.
6. Review application logs.
7. Confirm authentication, tickets and notifications work.

Avoid destructive database migrations without a tested recovery plan.

## 17. Docker Deployment

The repository includes:

- Dockerfile
- docker-compose.yml

Docker deployment requires a compatible Docker Engine and Docker Compose installation.

If Docker is unavailable, deploy using locally installed Node.js, MongoDB and Redis-compatible services.

## 18. Final Production Release Checklist

- [ ] Production environment variables configured.
- [ ] Strong JWT secret configured.
- [ ] MongoDB authentication enabled.
- [ ] Redis authentication and network restrictions configured.
- [ ] HTTPS enabled.
- [ ] Correct frontend CORS origin configured.
- [ ] Swagger URL configured.
- [ ] Dependencies installed.
- [ ] All automated tests passing.
- [ ] Health endpoint verified.
- [ ] Notification worker running.
- [ ] Logging and monitoring configured.
- [ ] Database backup configured.
- [ ] Restore procedure tested.
- [ ] Rollback procedure prepared.
- [ ] No secrets committed to Git.
- [ ] Final production smoke tests completed.
