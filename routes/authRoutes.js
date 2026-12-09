const express = require("express");
const { body, validationResult } = require("express-validator");
const protect = require("../middleware/authMiddleware");
const authLimiter = require("../middleware/authLimiter");


const {
    registerUser,
    loginUser,
    getProfile
} = require("../controllers/authController");

const router = express.Router();

// Validation middleware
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
 * /api/auth/register:
 *   post:
 *     summary: Register a new customer
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *             properties:
 *               name:
 *                 type: string
 *                 example: Vedant
 *               email:
 *                 type: string
 *                 example: vedant@example.com
 *               password:
 *                 type: string
 *                 example: Password123
  *     responses:
 *       201:
 *         description: Registration successful
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 *       400:
 *         description: Validation error
 *       409:
 *         description: Email already registered
 *       500:
 *         description: Internal server error
 */
// Register API
router.post(
    "/register",
    authLimiter,
    [
        body("name")
            .trim()
            .isLength({ min: 2, max: 50 })
            .withMessage("Name must be between 2 and 50 characters"),

        body("email")
            .trim()
            .isEmail()
            .withMessage("Enter a valid email")
            .normalizeEmail(),

        body("password")
            .isString()
            .isLength({ min: 8, max: 72 })
            .withMessage("Password must be between 8 and 72 characters")
    ],
    validateRequest,
    registerUser
);
/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 example: vedant@example.com
 *               password:
 *                 type: string
 *                 example: Password123
  *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 *       401:
 *         description: Invalid email or password
 *       403:
 *         description: Account is inactive
 *       400:
 *         description: Validation error
 */
router.post(
    "/login",
    authLimiter,
    [
        body("email")
            .trim()
            .isEmail()
            .withMessage("Enter a valid email")
            .normalizeEmail(),

        body("password")
            .isString()
            .notEmpty()
            .withMessage("Password is required")
    ],
    validateRequest,
    loginUser
);
/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Get logged-in user profile
 *     tags: [Authentication]
 *     security:
 *       - BearerAuth: []
  *     responses:
 *       200:
 *         description: User profile retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ProfileResponse'
  *       401:
 *         description: Unauthorized - Invalid or missing token
 *       500:
 *         description: Internal server error
 */
router.get("/me", protect, getProfile);

module.exports = router;