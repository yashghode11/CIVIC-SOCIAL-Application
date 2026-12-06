
const jwt = require("jsonwebtoken");
const User = require("../models/User.js");

// Verify authentication and retrieve the current user.
const authMiddleware = async (req, res, next) => {
    try {
        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET is not configured.");

            return res.status(500).json({
                message: "Authentication service is not configured.",
            });
        }

        const token = req.cookies?.token;

        if (!token) {
            return res.status(401).json({
                message: "Unauthorized. Please login first.",
            });
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const user = await User.findById(decoded.userId)
            .select("_id name email role");

        if (!user) {
            return res.status(401).json({
                message: "User account not found. Please login again.",
            });
        }

        req.user = {
            userId: user._id.toString(),
            name: user.name,
            email: user.email,
            role: user.role,
        };

        next();

    } catch (err) {
        if (
            err.name === "JsonWebTokenError" ||
            err.name === "TokenExpiredError"
        ) {
            return res.status(401).json({
                message: "Invalid or expired token. Please login again.",
            });
        }

        console.error("Authentication error:", err);

        return res.status(500).json({
            message: "Authentication failed.",
        });
    }
};


// Authorize users based on their roles.
const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                message: "Please authenticate first.",
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                message: "Access denied. You do not have permission.",
            });
        }

        next();
    };
};


module.exports = {
    authMiddleware,
    authorizeRoles,
};
