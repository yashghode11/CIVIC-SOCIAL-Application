
const express = require("express");
const router = express.Router();

const uploadComplaintImages = require("../middleware/uploadMiddleware");

const {
    registerComplaint,
    addComplaintImages,
    getMyComplaints,
    getComplaint,
    updateComplaintStatus,
    assignComplaint,
    getAssignedComplaints,
    getAllComplaints,
    getDashboardStats
} = require("../controllers/complaintController.js");

const {
    authMiddleware,
    authorizeRoles,
} = require("../middleware/authMiddleware.js");


router.get(
    "/stats",
    authMiddleware,
    authorizeRoles("ADMIN"),
    getDashboardStats
);

// Citizen routes
router.post(
    "/register",
    authMiddleware,
    authorizeRoles("CITIZEN"),
    uploadComplaintImages,
    registerComplaint
);

router.post(
    "/:id/images",
    authMiddleware,
    authorizeRoles("CITIZEN"),
    uploadComplaintImages,
    addComplaintImages
);

router.get(
    "/myComplaints",
    authMiddleware,
    authorizeRoles("CITIZEN"),
    getMyComplaints
);

// Worker routes
router.get(
    "/assigned-complaints",
    authMiddleware,
    authorizeRoles("WORKER"),
    getAssignedComplaints
);

// Admin routes
router.get(
    "/all",
    authMiddleware,
    authorizeRoles("ADMIN"),
    getAllComplaints
);

router.patch(
    "/:id/assign",
    authMiddleware,
    authorizeRoles("ADMIN"),
    assignComplaint
);

// Routes accessible to all authenticated roles.
// Controllers still enforce complaint ownership and assignment.
router.get(
    "/:id",
    authMiddleware,
    getComplaint
);

router.patch(
    "/:id/status",
    authMiddleware,
    updateComplaintStatus
);



module.exports = router;
