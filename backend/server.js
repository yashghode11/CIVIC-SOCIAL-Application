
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

const app = express();

// Configure application middleware
app.use(
    cors({
        origin: process.env.FRONTEND_URL || "http://localhost:5173",
        credentials: true,
    })
);

app.use(express.json());
app.use(cookieParser());

// Register API routes
app.use("/api/auth", authRoutes);
app.use("/api/complaints", complaintRoutes);
app.use("/api/users", userRoutes);

// Health-check route
app.get("/", (req, res) => {
    res.status(200).send("Civic Social API is running");
});

// Start the server only after MongoDB connects successfully
const startServer = async () => {
    try {
        await connectDB();

        const PORT = process.env.PORT || 3000;

        app.listen(PORT, () => {
            console.log(`Backend server is running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Failed to start the server:", error.message);
        process.exit(1);
    }
};

startServer();
