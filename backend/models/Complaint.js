
const mongoose = require("mongoose");

const complaintSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
            minlength: 5,
            maxlength: 120
        },

        description: {
            type: String,
            required: true,
            trim: true,
            minlength: 10,
            maxlength: 2000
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

        // Keep this field for existing frontend compatibility.
        location: {
            type: String,
            required: true,
            trim: true,
            maxlength: 300
        },

        // Structured location information.
        locationDetails: {
            address: {
                type: String,
                trim: true,
                maxlength: 300,
                default: ""
            },

            description: {
                type: String,
                trim: true,
                maxlength: 300,
                default: ""
            },

            coordinates: {
                type: {
                    type: String,
                    enum: ["Point"],
                    default: "Point"
                },

                coordinates: {
                    type: [Number],
                    default: undefined,
                    validate: {
                        validator: function (coordinates) {
                            if (coordinates === undefined) return true;

                            return (
                                Array.isArray(coordinates) &&
                                coordinates.length === 2 &&
                                Number.isFinite(coordinates[0]) &&
                                Number.isFinite(coordinates[1]) &&
                                coordinates[0] >= -180 &&
                                coordinates[0] <= 180 &&
                                coordinates[1] >= -90 &&
                                coordinates[1] <= 90
                            );
                        },
                        message: "Coordinates must contain valid longitude and latitude."
                    }
                }
            },

            source: {
                type: String,
                enum: ["MAP_PIN", "GPS", "MANUAL"],
                default: "MANUAL"
            }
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

// Indexes for frequently used queries.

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

complaintSchema.index({ createdAt: -1, _id: -1 });

// Geospatial index for location-based complaint searches.
complaintSchema.index({
    "locationDetails.coordinates": "2dsphere"
});

const Complaint = mongoose.model("Complaint", complaintSchema);

module.exports = Complaint;

