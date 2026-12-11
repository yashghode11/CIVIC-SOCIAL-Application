
const mongoose = require("mongoose");

const complaintSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            required: true,
            trim: true
        },

        category: {
            type: String,
            required: true,
            enum: [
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
                "OTHER"
            ]
        },

        priority: {
            type: String,
            enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
            default: "MEDIUM"
        },

        status: {
            type: String,
            enum: [
                "REPORTED",
                "UNDER_REVIEW",
                "ASSIGNED",
                "IN_PROGRESS",
                "RESOLVED",
                "VERIFIED",
                "REOPENED"
            ],
            default: "REPORTED"
        },

        location: {
            type: String,
            required: true
        },

        images: {
            type: [String],
            default: []
        },

        reportedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        assignedTo: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        department: {
            type: String,
            default: ""
        }
    },
    { timestamps: true }
);

// Indexes for frequently used queries

complaintSchema.index({ reportedBy: 1, createdAt: -1 });

complaintSchema.index({ assignedTo: 1, createdAt: -1 });

complaintSchema.index({
    status: 1,
    createdAt: -1,
    _id: -1
});

complaintSchema.index({
    category: 1,
    createdAt: -1,
    _id: -1
});

complaintSchema.index({ priority: 1, createdAt: -1 });

// Admin dashboard default sorting
complaintSchema.index({ createdAt: -1, _id: -1 });

const Complaint = mongoose.model("Complaint", complaintSchema);

module.exports = Complaint;
