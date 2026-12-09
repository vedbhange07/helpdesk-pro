
const { spawnSync } = require("child_process");

describe("Environment Configuration Tests", () => {
    const baseEnv = {
        ...process.env,
        NODE_ENV: "production",
        MONGO_URI: "mongodb://127.0.0.1:27017/helpdeskpro",
        JWT_SECRET: "a".repeat(32),
        CLIENT_URL: "http://localhost:3000"
    };

    const runEnvValidation = (overrides = {}, remove = []) => {
        const env = { ...baseEnv, ...overrides };

        remove.forEach((key) => {
            delete env[key];
        });

        return spawnSync(
            process.execPath,
            [
                "-e",
                `
                const config = require("./config/env");
                console.log(JSON.stringify({
                    swaggerUrl: config.SWAGGER_SERVER_URL,
                    redisPort: config.REDIS_PORT
                }));
                `
            ],
            {
                cwd: process.cwd(),
                env,
                encoding: "utf8"
            }
        );
    };

    test("Should accept valid production configuration", () => {
        const result = runEnvValidation();

        expect(result.status).toBe(0);
        expect(JSON.parse(result.stdout.trim())).toEqual({
            swaggerUrl: "http://localhost:5000",
            redisPort: 6379
        });
    });

    test("Should reject missing JWT secret", () => {
        const result = runEnvValidation({}, ["JWT_SECRET"]);

        expect(result.status).toBe(1);
        expect(result.stderr).toContain("Environment validation failed");
    });

    test("Should reject JWT secret shorter than 32 characters", () => {
        const result = runEnvValidation({
            JWT_SECRET: "short-secret"
        });

        expect(result.status).toBe(1);
        expect(result.stderr).toContain("Environment validation failed");
    });

    test("Should reject invalid Swagger server URL", () => {
        const result = runEnvValidation({
            SWAGGER_SERVER_URL: "invalid-url"
        });

        expect(result.status).toBe(1);
        expect(result.stderr).toContain("Environment validation failed");
    });

    test("Should accept a valid custom Swagger server URL", () => {
        const result = runEnvValidation({
            SWAGGER_SERVER_URL: "https://api.example.com"
        });

        expect(result.status).toBe(0);

        expect(JSON.parse(result.stdout.trim()).swaggerUrl)
            .toBe("https://api.example.com");
    });

    test("Should reject an invalid Redis port", () => {
        const result = runEnvValidation({
            REDIS_PORT: "70000"
        });

        expect(result.status).toBe(1);
        expect(result.stderr).toContain("Environment validation failed");
    });
});
