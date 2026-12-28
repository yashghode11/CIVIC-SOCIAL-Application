
// Load environment variables before importing application modules
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

// Import database connection and application routes
const connectDB = require("./config/db.js");
const authRoutes = require("./routes/authRoutes");
const complaintRoutes = require("./routes/complaintRoutes.js");
const userRoutes = require("./routes/userRoutes.js");
const geocodingRoutes = require("./routes/geocodingRoutes");

const app = express();
app.set("trust proxy", Number(process.env.TRUST_PROXY_HOPS) || 0);

// Configure application middleware

const allowedOrigins = [
    "http://localhost:5173",
    "http://10.205.221.30:5173",
    process.env.CLIENT_ORIGIN?.replace(/\/+$/, ""),
].filter(Boolean);

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin || allowedOrigins.includes(origin)) {
                return callback(null, true);
            }

           const error = new Error("Not allowed by CORS");
error.status = 403;
return callback(error);
        },
        credentials: true
    })
);


app.use(express.json());
app.use(cookieParser());
app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});

// Register API routes
app.use("/api/auth", authRoutes);
app.use("/api/complaints", complaintRoutes);
app.use("/api/users", userRoutes);
app.use("/api/geocoding", geocodingRoutes);

// Health-check route
app.get("/api/health", (req, res) => res.json({ status: "ok" }));

// TEMPORARY: delete after Step 4
app.get("/api/debug-ip", (req, res) => res.json({ ip: req.ip }));

app.use((err, req, res, next) => {
    const status = err.status || 500;
    if (status === 500) console.error(err);
    res.status(status).json({
        message: status === 500 ? "Something went wrong." : err.message,
    });
});

// Start the server only after MongoDB connects successfully
const startServer = async () => {
    try {
        await connectDB();

        const PORT = process.env.PORT || 3000;

        app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
});
    } catch (error) {
        console.error("Failed to start the server:", error.message);
        process.exit(1);
    }
};

startServer();
