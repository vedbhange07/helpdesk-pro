const Joi = require("joi");

const envSchema = Joi.object({
    NODE_ENV: Joi.string()
        .valid("development", "production", "test")
        .default("development"),

    PORT: Joi.number()
        .default(5000),

    MONGO_URI: Joi.string()
        .required(),

    JWT_SECRET: Joi.string()
        .min(32)
        .required(),

    JWT_EXPIRES_IN: Joi.string()
        .default("1d"),

    REDIS_HOST: Joi.string()
        .default("127.0.0.1"),

    REDIS_PORT: Joi.number()
        .port()
        .default(6379),

    REDIS_USERNAME: Joi.string()
        .allow("")
        .optional(),

    REDIS_PASSWORD: Joi.string()
        .allow("")
        .optional(),

    REDIS_TLS: Joi.boolean()
        .default(false),

    TEST_MONGO_URI: Joi.string()
        .when("NODE_ENV", {
            is: "test",
            then: Joi.required(),
            otherwise: Joi.optional()
        }),

        CLIENT_URL: Joi.string()
        .required()
        .custom((value, helpers) => {
            const origins = value.split(",").map(origin => origin.trim());

            const invalidOrigin = origins.some(origin => {
                return !origin || Joi.string().uri().validate(origin).error;
            });

            if (invalidOrigin) {
                return helpers.error("string.uri");
            }

            return value;
        }),

    SWAGGER_SERVER_URL: Joi.string()
        .uri({ scheme: ["http", "https"] })
        .default("http://localhost:5000")

}).unknown(true);

const { error, value } = envSchema.validate(process.env, {
    abortEarly: false,
    convert: true
});

if (error) {
    console.error("Environment validation failed:");

    error.details.forEach((detail) => {
        console.error(`- ${detail.message}`);
    });

    process.exit(1);
}

process.env = {
    ...process.env,
    ...value
};

module.exports = value;