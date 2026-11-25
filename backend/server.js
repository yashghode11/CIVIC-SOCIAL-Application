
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

// Connect to MongoDB
connectDB();

// Configure application middleware
app.use(cors({
    origin: "http://localhost:5173",
    credentials: true,
}));

app.use(express.json());
app.use(cookieParser());

// Register API routes
app.use("/api/auth", authRoutes);
app.use("/api/complaints", complaintRoutes);
app.use("/api/users", userRoutes);

// Health-check route
app.get("/", (req, res) => {
    res.send("Civic Social API is running");
});

// Start the backend server
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Backend server is running on port ${PORT}`);
});
