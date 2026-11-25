
const Complaint = require("../models/Complaint.js");
const User = require("../models/User.js");

// 1. Register a complaint

const {
    uploadImage,
    deleteImage,
} = require("../services/imageUploadService");

// Register a complaint with optional image attachments.
const registerComplaint = async (req, res) => {
    const uploadedImages = [];

    try {
        const { title, description, category, location } = req.body;

        // Validate required complaint information.
        if (!title || !description || !category || !location) {
            return res.status(400).json({
                message: "Please provide all required fields.",
            });
        }

        const files = req.files || [];

        // Upload all selected images to Cloudinary.
        const uploadResults = await Promise.allSettled(
            files.map((file) => uploadImage(file.buffer))
        );

        // Collect successfully uploaded images.
        uploadResults.forEach((result) => {
            if (result.status === "fulfilled") {
                uploadedImages.push(result.value);
            }
        });

        // If any upload failed, remove successful uploads.
        const uploadFailed = uploadResults.some(
            (result) => result.status === "rejected"
        );

        if (uploadFailed) {
            const failedUpload = uploadResults.find(
    (result) => result.status === "rejected"
);

console.error(
    "Image upload failed:",
    failedUpload?.reason
);
            await Promise.allSettled(
                uploadedImages.map((image) => deleteImage(image.publicId))
            );

            return res.status(502).json({
                message: "Unable to upload complaint images. Please try again.",
            });
        }

        // Create the complaint with secure Cloudinary image URLs.
        const newComplaint = await Complaint.create({
            title,
            description,
            category,
            location,
            reportedBy: req.user.userId,
            images: uploadedImages.map((image) => image.url),
        });

        return res.status(201).json({
            message: "Complaint registered successfully.",
            complaint: newComplaint,
        });

    } catch (err) {
        // Remove uploaded Cloudinary images if database saving fails.
        await Promise.allSettled(
            uploadedImages.map((image) => deleteImage(image.publicId))
        );

        console.error("Register complaint error:", err);

        if (err.name === "ValidationError") {
            return res.status(400).json({
                message: err.message,
            });
        }

        return res.status(500).json({
            message: "Unable to register complaint.",
        });
    }
};


// 2. Get complaints reported by the logged-in citizen
const getMyComplaints = async (req, res) => {
    try {
        const complaints = await Complaint.find({
            reportedBy: req.user.userId
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Complaints retrieved successfully",
            complaints
        });
    } catch (err) {
        return res.status(500).json({
            message: "Something went wrong"
        });
    }
};


/**
 * Get a single complaint with role-based access control.
 * Citizens can view their own complaints.
 * Workers can view complaints assigned to them.
 * Admins can view all complaints.
 */
const getComplaint = async (req, res) => {
    try {
        // 1. Identify the logged-in user.
        const existingUser = await User.findById(req.user.userId);

        if (!existingUser) {
            return res.status(401).json({
                message: "User not found. Please login again",
            });
        }

        // 2. Fetch complaint using the ID from route parameters.
        const complaint = await Complaint.findById(req.params.id)
            .populate("reportedBy", "name email")
            .populate("assignedTo", "name email");

        if (!complaint) {
            return res.status(404).json({
                message: "Complaint not found",
            });
        }

        // 3. Get the IDs from populated user objects.
        const reportedById = complaint.reportedBy?._id?.toString();
        const assignedToId = complaint.assignedTo?._id?.toString();
        const currentUserId = existingUser._id.toString();

        // 4. Citizens can access only their own complaints.
        if (
            existingUser.role === "CITIZEN" &&
            reportedById !== currentUserId
        ) {
            return res.status(403).json({
                message: "You are not the owner of this complaint",
            });
        }

        // 5. Workers can access only complaints assigned to them.
        if (
            existingUser.role === "WORKER" &&
            assignedToId !== currentUserId
        ) {
            return res.status(403).json({
                message: "You are not assigned to this complaint",
            });
        }

        // 6. Admins can access all complaints.
        return res.status(200).json({
            message: "Complaint retrieved successfully",
            complaint,
        });

    } catch (err) {
        // Handle invalid MongoDB ObjectIds.
        if (err.name === "CastError") {
            return res.status(400).json({
                message: "Invalid complaint ID",
            });
        }

        console.error("Get complaint error:", err);

        return res.status(500).json({
            message: "Something went wrong",
        });
    }
};


// 4. Update complaint status according to user role
const updateComplaintStatus = async (req, res) => {
    const allowedStatuses = [
        "REPORTED",
        "UNDER_REVIEW",
        "ASSIGNED",
        "IN_PROGRESS",
        "RESOLVED",
        "VERIFIED",
        "REOPENED"
    ];

    const allowedTransitions = {
        ADMIN: {
            REPORTED: ["UNDER_REVIEW"],
            REOPENED: ["UNDER_REVIEW"]
        },

        WORKER: {
            ASSIGNED: ["IN_PROGRESS"],
            IN_PROGRESS: ["RESOLVED"]
        },

        CITIZEN: {
            RESOLVED: ["VERIFIED", "REOPENED"]
        }
    };

    try {
        const { status } = req.body;

        if (!status || !allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid complaint status"
            });
        }

        const existingUser = await User.findById(req.user.userId);

        if (!existingUser) {
            return res.status(401).json({
                message: "User not found. Please login again"
            });
        }

        const complaint = await Complaint.findById(req.params.id);

        if (!complaint) {
            return res.status(404).json({
                message: "Complaint not found"
            });
        }

        // Citizens can update only their own complaints.
        if (
            existingUser.role === "CITIZEN" &&
            String(complaint.reportedBy) !== String(existingUser._id)
        ) {
            return res.status(403).json({
                message: "You can only update your own complaints"
            });
        }

        // Workers can update only complaints assigned to them.
        if (
            existingUser.role === "WORKER" &&
            String(complaint.assignedTo) !== String(existingUser._id)
        ) {
            return res.status(403).json({
                message: "You can only update complaints assigned to you"
            });
        }

        const currentStatus = complaint.status;
        const userRole = existingUser.role;

        const allowedNextStatuses =
            allowedTransitions[userRole]?.[currentStatus] || [];

        if (!allowedNextStatuses.includes(status)) {
            return res.status(400).json({
                message: `Cannot change status from ${currentStatus} to ${status} as ${userRole}`
            });
        }

        // If the citizen reopens the issue, the old assignment
        // is cleared so the admin can assign it again.
        if (userRole === "CITIZEN" && status === "REOPENED") {
            complaint.assignedTo = null;
        }

        complaint.status = status;

        await complaint.save();

        return res.status(200).json({
            message: "Complaint status updated successfully",
            complaint
        });
    } catch (err) {
        if (err.name === "CastError") {
            return res.status(400).json({
                message: "Invalid complaint ID"
            });
        }

        return res.status(500).json({
            message: "Something went wrong"
        });
    }
};

// 5. Assign a complaint to a worker (admin only)
const assignComplaint = async (req, res) => {
    try {
        const { workerId } = req.body;

        const existingUser = await User.findById(req.user.userId);

        if (!existingUser) {
            return res.status(401).json({
                message: "User not found. Please login again"
            });
        }

        if (existingUser.role !== "ADMIN") {
            return res.status(403).json({
                message: "Only admins can assign complaints to workers"
            });
        }

        if (!workerId) {
            return res.status(400).json({
                message: "Please provide workerId to assign complaint"
            });
        }

        // Validate workerId before querying MongoDB.
        if (!/^[a-fA-F0-9]{24}$/.test(workerId)) {
            return res.status(400).json({
                message: "Invalid worker ID"
            });
        }

        const complaint = await Complaint.findById(req.params.id);

        if (!complaint) {
            return res.status(404).json({
                message: "Complaint not found"
            });
        }

        if (complaint.assignedTo) {
            return res.status(400).json({
                message: "Complaint is already assigned to a worker"
            });
        }

        if (
            complaint.status !== "UNDER_REVIEW" &&
            complaint.status !== "REOPENED"
        ) {
            return res.status(400).json({
                message: "Complaint must be in UNDER_REVIEW or REOPENED status to be assigned"
            });
        }

        const worker = await User.findById(workerId);

        if (!worker || worker.role !== "WORKER") {
            return res.status(404).json({
                message: "Worker not found. Please provide a valid worker"
            });
        }

        complaint.assignedTo = worker._id;
        complaint.status = "ASSIGNED";

        await complaint.save();

        return res.status(200).json({
            message: "Complaint assigned successfully",
            complaint
        });
    } catch (err) {
        if (err.name === "CastError") {
            return res.status(400).json({
                message: "Invalid ID"
            });
        }

        return res.status(500).json({
            message: "Something went wrong"
        });
    }
};

// 6. Get complaints assigned to the logged-in worker
const getAssignedComplaints = async (req, res) => {
    try {
        const existingUser = await User.findById(req.user.userId);

        if (!existingUser) {
            return res.status(401).json({
                message: "User not found. Please login again"
            });
        }

        if (existingUser.role !== "WORKER") {
            return res.status(403).json({
                message: "Only workers can view assigned complaints"
            });
        }

        const complaints = await Complaint.find({
            assignedTo: existingUser._id
        })
            .populate("reportedBy", "name email role")
            .populate("assignedTo", "name email role")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Assigned complaints retrieved successfully",
            complaints
        });
    } catch (err) {
        return res.status(500).json({
            message: "Something went wrong"
        });
    }
};

// 7. Get all complaints (admin only)
const getAllComplaints = async (req, res) => {
    try {
        const existingUser = await User.findById(req.user.userId);

        if (!existingUser) {
            return res.status(401).json({
                message: "User not found. Please login again"
            });
        }

        if (existingUser.role !== "ADMIN") {
            return res.status(403).json({
                message: "Only admins can view all complaints"
            });
        }

        const complaints = await Complaint.find()
            .populate("reportedBy", "name email")
            .populate("assignedTo", "name email")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            message: "All complaints retrieved successfully",
            complaints
        });
    } catch (err) {
        return res.status(500).json({
            message: "Something went wrong"
        });
    }
};

module.exports = {
    registerComplaint,
    getMyComplaints,
    getComplaint,
    updateComplaintStatus,
    assignComplaint,
    getAssignedComplaints,
    getAllComplaints
};
