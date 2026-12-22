
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User.js");


// ==========================================
// AUTHENTICATION MIDDLEWARE
// ==========================================

const authMiddleware = async (req, res, next) => {
    try {

        // 1. Verify JWT secret configuration
        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET is not configured.");

            return res.status(500).json({
                message: "Authentication service is not configured.",
            });
        }


        // 2. Retrieve token from HTTP-only cookie
        const token = req.cookies?.token;

        if (!token) {
            return res.status(401).json({
                message: "Unauthorized. Please login first.",
            });
        }


        // 3. Verify token and explicitly allow HS256 only
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            {
                algorithms: ["HS256"],
            }
        );


        // 4. Validate decoded JWT payload
        if (
            typeof decoded !== "object" ||
            decoded === null ||
            !decoded.userId
        ) {
            return res.status(401).json({
                message: "Invalid authentication token. Please login again.",
            });
        }


        // 5. Validate MongoDB ObjectId
        if (!mongoose.isValidObjectId(decoded.userId)) {
            return res.status(401).json({
                message: "Invalid authentication token. Please login again.",
            });
        }


        // 6. Retrieve authenticated user
        const user = await User.findById(decoded.userId)
            .select("_id name email role");


        // 7. Check whether the user still exists
        if (!user) {
            return res.status(401).json({
                message: "User account not found. Please login again.",
            });
        }


        // 8. Attach authenticated user to request
        req.user = {
            userId: user._id.toString(),
            name: user.name,
            email: user.email,
            role: user.role,
        };


        // 9. Continue to the next middleware/controller
        return next();

    } catch (err) {

        // Handle JWT-related errors
        if (
            err instanceof jwt.JsonWebTokenError ||
            err instanceof jwt.TokenExpiredError ||
            err instanceof jwt.NotBeforeError
        ) {
            return res.status(401).json({
                message: "Invalid or expired token. Please login again.",
            });
        }


        // Handle unexpected server/database errors
        console.error("Authentication error:", err);

        return res.status(500).json({
            message: "Authentication failed.",
        });
    }
};


// ==========================================
// ROLE AUTHORIZATION MIDDLEWARE
// ==========================================

const authorizeRoles = (...allowedRoles) => {

    return (req, res, next) => {

        // 1. Ensure authentication happened first
        if (!req.user) {
            return res.status(401).json({
                message: "Please authenticate first.",
            });
        }


        // 2. Verify user's role
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                message: "Access denied. You do not have permission.",
            });
        }


        // 3. Continue if authorized
        return next();
    };
};


// ==========================================
// EXPORT MIDDLEWARE
// ==========================================

module.exports = {
    authMiddleware,
    authorizeRoles,
};
