
const User = require("../models/User.js");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// ==========================================
// CONSTANTS
// ==========================================

const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_BYTES = 72;

const JWT_EXPIRY = "1d";
const JWT_ALGORITHM = "HS256";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


// ==========================================
// REGISTER USER
// ==========================================

const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body || {};

        // Validate data types
        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                message: "Please provide valid name, email and password.",
            });
        }

        const normalizedName = name.trim();
        const normalizedEmail = email.trim().toLowerCase();

        // Validate required fields
        if (!normalizedName || !normalizedEmail || !password) {
            return res.status(400).json({
                message: "Please provide name, email and password.",
            });
        }

        // Validate email
        if (!emailRegex.test(normalizedEmail)) {
            return res.status(400).json({
                message: "Please provide a valid email address.",
            });
        }

        // Validate name
        if (
            normalizedName.length < 2 ||
            normalizedName.length > 50
        ) {
            return res.status(400).json({
                message: "Name must be between 2 and 50 characters.",
            });
        }

        // Validate password
        if (password.length < PASSWORD_MIN_LENGTH) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters.",
            });
        }

        if (Buffer.byteLength(password, "utf8") > PASSWORD_MAX_BYTES) {
            return res.status(400).json({
                message: "Password cannot exceed 72 bytes.",
            });
        }

        // Check existing user
        const existingUser = await User.findOne({
            email: normalizedEmail,
        });

        if (existingUser) {
            return res.status(409).json({
                message: "User already exists.",
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Create user
        const newUser = await User.create({
            name: normalizedName,
            email: normalizedEmail,
            password: hashedPassword,
        });

        return res.status(201).json({
            message: "User registered successfully.",
            user: {
                id: newUser._id,
                name: newUser.name,
                email: newUser.email,
                role: newUser.role,
            },
        });

    } catch (err) {
        console.error("Registration error:", err);

        if (err.code === 11000) {
            return res.status(409).json({
                message: "An account with this email already exists.",
            });
        }

        if (err.name === "ValidationError") {
            return res.status(400).json({
                message: "Please provide valid registration details.",
            });
        }

        return res.status(500).json({
            message: "Unable to register user.",
        });
    }
};


// ==========================================
// LOGIN USER
// ==========================================

const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body || {};

        // Validate data types
        if (
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                message: "Please provide email and password.",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (!normalizedEmail || !password) {
            return res.status(400).json({
                message: "Please provide email and password.",
            });
        }

        if (!emailRegex.test(normalizedEmail)) {
            return res.status(400).json({
                message: "Please provide a valid email address.",
            });
        }

        if (Buffer.byteLength(password, "utf8") > PASSWORD_MAX_BYTES) {
            return res.status(400).json({
                message: "Invalid email or password.",
            });
        }

        // Find user
        const existingUser = await User.findOne({
            email: normalizedEmail,
        });

        if (!existingUser) {
            return res.status(401).json({
                message: "Invalid email or password.",
            });
        }

        // Compare password
        const isCorrectPassword = await bcrypt.compare(
            password,
            existingUser.password
        );

        if (!isCorrectPassword) {
            return res.status(401).json({
                message: "Invalid email or password.",
            });
        }

        // Validate JWT secret
        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET is not configured.");

            return res.status(500).json({
                message: "Authentication service is not configured.",
            });
        }

        // Generate JWT
        const token = jwt.sign(
            {
                userId: existingUser._id.toString(),
            },
            process.env.JWT_SECRET,
            {
                expiresIn: JWT_EXPIRY,
                algorithm: JWT_ALGORITHM,
            }
        );

        // Set authentication cookie
        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 24 * 60 * 60 * 1000,
        });

        return res.status(200).json({
            message: "Logged in successfully.",
            user: {
                id: existingUser._id,
                name: existingUser.name,
                email: existingUser.email,
                role: existingUser.role,
            },
        });

    } catch (err) {
        console.error("Login error:", err);

        return res.status(500).json({
            message: "Unable to login. Please try again.",
        });
    }
};


// ==========================================
// GET CURRENT USER
// ==========================================

const getCurrentUser = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId)
            .select("_id name email role");

        if (!user) {
            return res.status(404).json({
                message: "User not found.",
            });
        }

        return res.status(200).json({
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        });

    } catch (err) {
        console.error("Get current user error:", err);

        return res.status(500).json({
            message: "Unable to retrieve user details.",
        });
    }
};


// ==========================================
// LOGOUT USER
// ==========================================

const logoutUser = (req, res) => {
    res.clearCookie("token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
    });

    return res.status(200).json({
        message: "Logged out successfully.",
    });
};


// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
    registerUser,
    loginUser,
    getCurrentUser,
    logoutUser,
};
