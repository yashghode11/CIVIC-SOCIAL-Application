
const User = require("../models/User.js");

const getWorkers = async (req, res) => {
    try {
        const workers = await User.find({
            role: "WORKER",
        }).select("name email");

        return res.status(200).json({
            message: "Workers retrieved successfully",
            workers,
        });

    } catch (err) {
        console.error("Error fetching workers:", err);

        return res.status(500).json({
            message: "Something went wrong while fetching workers.",
        });
    }
};

module.exports = { getWorkers };
