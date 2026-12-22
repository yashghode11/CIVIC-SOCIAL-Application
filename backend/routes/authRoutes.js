
const express = require("express");
const { rateLimit } = require("express-rate-limit");

const router = express.Router();

const {
    registerUser,
    loginUser,
    getCurrentUser,
    logoutUser,
} = require("../controllers/authController.js");

const {
    authMiddleware,
} = require("../middleware/authMiddleware.js");

// ==========================================
// LOGIN RATE LIMITER
// Maximum 10 attempts per 15 minutes
// ==========================================

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        message: "Too many login attempts. Please try again after 15 minutes.",
    },
});

// ==========================================
// REGISTRATION RATE LIMITER
// Maximum 5 attempts per hour
// ==========================================

const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        message: "Too many registration attempts. Please try again after an hour.",
    },
});

// ==========================================
// AUTHENTICATION ROUTES
// ==========================================

router.post("/register", registerLimiter, registerUser);

router.post("/login", loginLimiter, loginUser);

router.get("/me", authMiddleware, getCurrentUser);

router.post("/logout", logoutUser);

module.exports = router;
