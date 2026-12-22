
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

// Configure application middleware

const allowedOrigins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://10.205.221.30:5173"
];

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin || allowedOrigins.includes(origin)) {
                return callback(null, true);
            }

            return callback(new Error("Not allowed by CORS"));
        },
        credentials: true
    })
);


app.use(express.json());
app.use(cookieParser());

// Register API routes
app.use("/api/auth", authRoutes);
app.use("/api/complaints", complaintRoutes);
app.use("/api/users", userRoutes);
app.use("/api/geocoding", geocodingRoutes);

// Health-check route
app.get("/", (req, res) => {
    res.status(200).send("Civic Social API is running");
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
