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
        .default(6379),

    TEST_MONGO_URI: Joi.string()
        .when("NODE_ENV", {
            is: "test",
            then: Joi.required(),
            otherwise: Joi.optional()
        }),

    CLIENT_URL: Joi.string()
        .uri()
        .required()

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