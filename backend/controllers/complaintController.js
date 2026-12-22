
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
        let {
            title,
            description,
            category,
            location,
            locationDetails
        } = req.body;

        // Parse locationDetails when received through FormData.
        if (typeof locationDetails === "string") {
            try {
                locationDetails = JSON.parse(locationDetails);
            } catch {
                return res.status(400).json({
                    message: "Invalid location details format."
                });
            }
        }

        // Validate locationDetails structure.
        if (
            locationDetails !== undefined &&
            (
                typeof locationDetails !== "object" ||
                locationDetails === null ||
                Array.isArray(locationDetails)
            )
        ) {
            return res.status(400).json({
                message: "Invalid location details."
            });
        }

        let formattedLocationDetails;

        if (locationDetails) {
            const {
                address = "",
                description: locationDescription = "",
                coordinates,
                source = "MANUAL"
            } = locationDetails;

            if (
                typeof address !== "string" ||
                typeof locationDescription !== "string"
            ) {
                return res.status(400).json({
                    message: "Invalid location address or description."
                });
            }

            if (
                address.length > 300 ||
                locationDescription.length > 300
            ) {
                return res.status(400).json({
                    message: "Location address or description is too long."
                });
            }

            const allowedSources = ["MAP_PIN", "GPS", "MANUAL"];

            if (!allowedSources.includes(source)) {
                return res.status(400).json({
                    message: "Invalid location source."
                });
            }

            formattedLocationDetails = {
                address: address.trim(),
                description: locationDescription.trim(),
                source
            };

            // Validate GeoJSON coordinates when provided.
            if (coordinates !== undefined && coordinates !== null) {
                if (
                    typeof coordinates !== "object" ||
                    coordinates.type !== "Point" ||
                    !Array.isArray(coordinates.coordinates) ||
                    coordinates.coordinates.length !== 2
                ) {
                    return res.status(400).json({
                        message: "Invalid location coordinates."
                    });
                }

                const [longitude, latitude] = coordinates.coordinates;

                if (
                    typeof longitude !== "number" ||
                    typeof latitude !== "number" ||
                    !Number.isFinite(longitude) ||
                    !Number.isFinite(latitude) ||
                    longitude < -180 ||
                    longitude > 180 ||
                    latitude < -90 ||
                    latitude > 90
                ) {
                    return res.status(400).json({
                        message: "Please provide valid longitude and latitude."
                    });
                }

                formattedLocationDetails.coordinates = {
                    type: "Point",
                    coordinates: [longitude, latitude]
                };
            }
        }

        // Use the legacy location field for frontend compatibility.
        location =
            typeof location === "string" && location.trim()
                ? location.trim()
                : formattedLocationDetails?.address;

        // Validate required complaint information.
        if (
            typeof title !== "string" ||
            !title.trim() ||
            typeof description !== "string" ||
            !description.trim() ||
            typeof category !== "string" ||
            !category.trim() ||
            typeof location !== "string" ||
            !location.trim()
        ) {
            return res.status(400).json({
                message: "Please provide all required fields."
            });
        }

        const files = req.files || [];

        // Upload selected images to Cloudinary.
        const uploadResults = await Promise.allSettled(
            files.map((file) => uploadImage(file.buffer))
        );

        // Collect successfully uploaded images.
        uploadResults.forEach((result) => {
            if (result.status === "fulfilled") {
                uploadedImages.push(result.value);
            }
        });

        // Clean up successful uploads if any upload failed.
        const failedUpload = uploadResults.find(
            (result) => result.status === "rejected"
        );

        if (failedUpload) {
            console.error(
                "Complaint image upload failed:",
                failedUpload.reason
            );

            await Promise.allSettled(
                uploadedImages.map((image) =>
                    deleteImage(image.publicId)
                )
            );

            return res.status(502).json({
                message: "Unable to upload complaint images. Please try again."
            });
        }

        // Prepare complaint data.
        const complaintData = {
            title: title.trim(),
            description: description.trim(),
            category: category.trim(),
            location: location.trim(),
            reportedBy: req.user.userId,
            images: uploadedImages.map((image) => image.url)
        };

        // Add structured location only when provided.
        if (formattedLocationDetails) {
            complaintData.locationDetails = formattedLocationDetails;
        }

        // Save complaint to MongoDB.
        const newComplaint = await Complaint.create(complaintData);

        return res.status(201).json({
            message: "Complaint registered successfully.",
            complaint: newComplaint
        });

    } catch (err) {
        // Clean up uploaded images if database saving fails.
        await Promise.allSettled(
            uploadedImages.map((image) =>
                deleteImage(image.publicId)
            )
        );

        console.error("Register complaint error:", err);

        if (err.name === "ValidationError") {
            return res.status(400).json({
                message: err.message
            });
        }

        return res.status(500).json({
            message: "Unable to register complaint."
        });
    }
};


// Add additional images to an existing complaint.
const addComplaintImages = async (req, res) => {
    const uploadedImages = [];

    try {
        // 1. Find the complaint.
        const complaint = await Complaint.findById(req.params.id);

        if (!complaint) {
            return res.status(404).json({
                message: "Complaint not found.",
            });
        }

        // 2. Verify that the logged-in user is the complaint owner.
        if (String(complaint.reportedBy) !== String(req.user.userId)) {
            return res.status(403).json({
                message: "You can only add images to your own complaints.",
            });
        }

        // 3. Check whether images were selected.
        const files = req.files || [];

        if (files.length === 0) {
            return res.status(400).json({
                message: "Please select at least one image.",
            });
        }

        // 4. Enforce a maximum of 5 images per complaint.
        const existingImages = complaint.images || [];

        if (existingImages.length + files.length > 5) {
            return res.status(400).json({
                message: `You can add only ${5 - existingImages.length} more image(s).`,
            });
        }

        // 5. Upload the new images to Cloudinary.
        const uploadResults = await Promise.allSettled(
            files.map((file) => uploadImage(file.buffer))
        );

        uploadResults.forEach((result) => {
            if (result.status === "fulfilled") {
                uploadedImages.push(result.value);
            }
        });

        // 6. If any upload fails, clean up successful uploads.
        const failedUpload = uploadResults.find(
            (result) => result.status === "rejected"
        );

        if (failedUpload) {
            console.error("Additional image upload failed:", failedUpload.reason);

            await Promise.allSettled(
                uploadedImages.map((image) => deleteImage(image.publicId))
            );

            return res.status(502).json({
                message: "Unable to upload images. Please try again.",
            });
        }

        // 7. Append new image URLs without removing existing images.
        complaint.images.push(
            ...uploadedImages.map((image) => image.url)
        );

        await complaint.save();

        return res.status(200).json({
            message: "Additional images uploaded successfully.",
            complaint,
        });

    } catch (err) {
        // Clean up uploaded images if saving fails.
        await Promise.allSettled(
            uploadedImages.map((image) => deleteImage(image.publicId))
        );

        console.error("Add complaint images error:", err);

        if (err.name === "CastError") {
            return res.status(400).json({
                message: "Invalid complaint ID.",
            });
        }

        return res.status(500).json({
            message: "Unable to add complaint images.",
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
    const allowedTransitions = {
        ADMIN: {
            REPORTED: ["UNDER_REVIEW"],
            REOPENED: ["UNDER_REVIEW"],
        },

        WORKER: {
            ASSIGNED: ["IN_PROGRESS"],
            IN_PROGRESS: ["RESOLVED"],
        },

        CITIZEN: {
            RESOLVED: ["VERIFIED", "REOPENED"],
        },
    };

    try {
        const { status } = req.body;

        const allowedStatuses = [
            "REPORTED",
            "UNDER_REVIEW",
            "ASSIGNED",
            "IN_PROGRESS",
            "RESOLVED",
            "VERIFIED",
            "REOPENED",
        ];

        if (!status || !allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid complaint status.",
            });
        }

        // Get the current authenticated user.
        const existingUser = await User.findById(req.user.userId)
            .select("_id role");

        if (!existingUser) {
            return res.status(401).json({
                message: "User not found. Please login again.",
            });
        }

        // Validate complaint ID.
        if (!/^[a-fA-F0-9]{24}$/.test(req.params.id)) {
            return res.status(400).json({
                message: "Invalid complaint ID.",
            });
        }

        // Build the authorization conditions.
        const query = {
            _id: req.params.id,
        };

        if (existingUser.role === "CITIZEN") {
            query.reportedBy = existingUser._id;
        } else if (existingUser.role === "WORKER") {
            query.assignedTo = existingUser._id;
        } else if (existingUser.role !== "ADMIN") {
            return res.status(403).json({
                message: "You do not have permission to update complaints.",
            });
        }

        // Retrieve the complaint's current status.
        const complaint = await Complaint.findOne(query)
            .select("status");

        if (!complaint) {
            const exists = await Complaint.exists({
                _id: req.params.id,
            });

            if (!exists) {
                return res.status(404).json({
                    message: "Complaint not found.",
                });
            }

            return res.status(403).json({
                message: "You do not have permission to update this complaint.",
            });
        }

        const currentStatus = complaint.status;
        const userRole = existingUser.role;

        // Check whether the requested transition is allowed.
        const allowedNextStatuses =
            allowedTransitions[userRole]?.[currentStatus] || [];

        if (!allowedNextStatuses.includes(status)) {
            return res.status(400).json({
                message: `Cannot change status from ${currentStatus} to ${status} as ${userRole}.`,
            });
        }

        // Atomically update only if the complaint still has
        // the expected previous status and belongs to this user.
        const updatedComplaint = await Complaint.findOneAndUpdate(
            {
                ...query,
                status: currentStatus,
            },
            {
                $set: {
                    status,
                    ...(userRole === "CITIZEN" && status === "REOPENED"
                        ? { assignedTo: null }
                        : {}),
                },
            },
            {
                new: true,
                runValidators: true,
            }
        );

        if (!updatedComplaint) {
            return res.status(409).json({
                message: "Complaint was updated by another request. Please refresh and try again.",
            });
        }

        return res.status(200).json({
            message: "Complaint status updated successfully.",
            complaint: updatedComplaint,
        });

    } catch (err) {
        console.error("Update complaint status error:", err);

        if (err.name === "CastError") {
            return res.status(400).json({
                message: "Invalid complaint ID.",
            });
        }

        return res.status(500).json({
            message: "Unable to update complaint status.",
        });
    }
};


// 5. Assign a complaint to a worker (admin only)

const assignComplaint = async (req, res) => {
    try {
        const { workerId } = req.body;

        // Validate worker ID.
        if (!workerId) {
            return res.status(400).json({
                message: "Please provide workerId.",
            });
        }

        if (!/^[a-fA-F0-9]{24}$/.test(workerId)) {
            return res.status(400).json({
                message: "Invalid worker ID.",
            });
        }

        // Verify that the selected user is a worker.
        const worker = await User.findOne({
            _id: workerId,
            role: "WORKER",
        }).select("_id name email");

        if (!worker) {
            return res.status(404).json({
                message: "Worker not found. Please select a valid worker.",
            });
        }

        // Atomically assign or reassign the complaint.
        // Only eligible complaint statuses can be updated.
        const complaint = await Complaint.findOneAndUpdate(
            {
                _id: req.params.id,
                status: {
                    $in: ["UNDER_REVIEW", "REOPENED", "ASSIGNED"],
                },
            },
            {
                $set: {
                    assignedTo: worker._id,
                    status: "ASSIGNED",
                },
            },
            {
                new: true,
                runValidators: true,
            }
        )
            .populate("reportedBy", "name email")
            .populate("assignedTo", "name email");

        if (!complaint) {
            const existingComplaint = await Complaint.findById(
                req.params.id
            );

            if (!existingComplaint) {
                return res.status(404).json({
                    message: "Complaint not found.",
                });
            }

            return res.status(409).json({
                message: `Complaint cannot be assigned or reassigned because its current status is ${existingComplaint.status}.`,
            });
        }

        return res.status(200).json({
            message: "Complaint assigned or reassigned successfully.",
            complaint,
        });

    } catch (err) {
        console.error("Assign complaint error:", err);

        if (err.name === "CastError") {
            return res.status(400).json({
                message: "Invalid complaint ID.",
            });
        }

        return res.status(500).json({
            message: "Unable to assign complaint. Please try again.",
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
        const {
            page = "1",
            limit = "10",
            search = "",
            status,
            category,
            priority,
            sort = "newest",
        } = req.query;

        // Validate pagination parameters.
        if (
            !/^[1-9]\d*$/.test(String(page)) ||
            !/^[1-9]\d*$/.test(String(limit))
        ) {
            return res.status(400).json({
                message: "Page and limit must be positive integers.",
            });
        }

        const currentPage = Number(page);
        const pageSize = Number(limit);

        if (
            !Number.isSafeInteger(currentPage) ||
            !Number.isSafeInteger(pageSize) ||
            pageSize > 50
        ) {
            return res.status(400).json({
                message: "Invalid pagination values. Maximum limit is 50.",
            });
        }

        // Validate search input.
        const searchText = String(search).trim();

        if (searchText.length > 100) {
            return res.status(400).json({
                message: "Search cannot exceed 100 characters.",
            });
        }

        // Validate filters against Complaint model enums.
        const allowedStatuses = [
            "REPORTED",
            "UNDER_REVIEW",
            "ASSIGNED",
            "IN_PROGRESS",
            "RESOLVED",
            "VERIFIED",
            "REOPENED",
        ];

        const allowedCategories = [
            "ROAD",
            "ELECTRICITY",
            "GARBAGE",
            "STREETLIGHT",
            "WATER",
            "DRAINAGE",
            "TRAFFIC",
            "PUBLIC_PROPERTY",
            "ENVIRONMENT",
            "SANITATION",
            "OTHER",
        ];

        const allowedPriorities = [
            "LOW",
            "MEDIUM",
            "HIGH",
            "CRITICAL",
        ];

        if (status && !allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid status filter.",
            });
        }

        if (category && !allowedCategories.includes(category)) {
            return res.status(400).json({
                message: "Invalid category filter.",
            });
        }

        if (priority && !allowedPriorities.includes(priority)) {
            return res.status(400).json({
                message: "Invalid priority filter.",
            });
        }

        if (!["newest", "oldest"].includes(sort)) {
            return res.status(400).json({
                message: "Sort must be either newest or oldest.",
            });
        }

        // Build the database query.
        const filter = {};

        if (status) {
            filter.status = status;
        }

        if (category) {
            filter.category = category;
        }

        if (priority) {
            filter.priority = priority;
        }

        // Escape special regex characters in user search input.
        if (searchText) {
            const escapedSearch = searchText.replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            const searchRegex = new RegExp(escapedSearch, "i");

            filter.$or = [
                { title: searchRegex },
                { description: searchRegex },
                { location: searchRegex },
            ];
        }

        // Calculate pagination.
        const skip = (currentPage - 1) * pageSize;

        const sortOrder = sort === "oldest" ? 1 : -1;

        // Fetch complaints and total count simultaneously.
        const [complaints, totalComplaints] = await Promise.all([
            Complaint.find(filter)
                .populate("reportedBy", "name email")
                .populate("assignedTo", "name email")
                .sort({ createdAt: sortOrder, _id: sortOrder })
                .skip(skip)
                .limit(pageSize)
                .lean(),

            Complaint.countDocuments(filter),
        ]);

        const totalPages = Math.ceil(totalComplaints / pageSize);

        return res.status(200).json({
            message: "Complaints retrieved successfully.",

            complaints,

            pagination: {
                currentPage,
                pageSize,
                totalComplaints,
                totalPages,
                hasNextPage: currentPage < totalPages,
                hasPreviousPage: currentPage > 1 && totalPages > 0,
            },
        });

    } catch (err) {
        console.error("Get all complaints error:", err);

        return res.status(500).json({
            message: "Unable to retrieve complaints.",
        });
    }
};

// 8. Get global dashboard statistics (admin only)

const getDashboardStats = async (req, res) => {
    try {
        const result = await Complaint.aggregate([
            {
                $group: {
                    _id: null,

                    total: {
                        $sum: 1,
                    },

                    reported: {
                        $sum: {
                            $cond: [
                                { $eq: ["$status", "REPORTED"] },
                                1,
                                0,
                            ],
                        },
                    },

                    inProgress: {
                        $sum: {
                            $cond: [
                                {
                                    $in: [
                                        "$status",
                                        ["ASSIGNED", "IN_PROGRESS"],
                                    ],
                                },
                                1,
                                0,
                            ],
                        },
                    },

                    resolved: {
                        $sum: {
                            $cond: [
                                {
                                    $in: [
                                        "$status",
                                        ["RESOLVED", "VERIFIED"],
                                    ],
                                },
                                1,
                                0,
                            ],
                        },
                    },

                    verified: {
                        $sum: {
                            $cond: [
                                { $eq: ["$status", "VERIFIED"] },
                                1,
                                0,
                            ],
                        },
                    },
                },
            },
        ]);

        const stats = result[0] || {
            total: 0,
            reported: 0,
            inProgress: 0,
            resolved: 0,
            verified: 0,
        };

        delete stats._id;

        return res.status(200).json({
            message: "Dashboard statistics retrieved successfully.",
            stats,
        });

    } catch (err) {
        console.error("Dashboard statistics error:", err);

        return res.status(500).json({
            message: "Unable to retrieve dashboard statistics.",
        });
    }
};

module.exports = {
    registerComplaint,
     addComplaintImages, 
    getMyComplaints,
    getComplaint,
    updateComplaintStatus,
    assignComplaint,
    getAssignedComplaints,
    getAllComplaints,
    getDashboardStats
};
