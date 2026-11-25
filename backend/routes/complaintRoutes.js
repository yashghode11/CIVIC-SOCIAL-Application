const express = require("express");
const router = express.Router();
const uploadComplaintImages = require("../middleware/uploadMiddleware");

const {
    registerComplaint,
    getMyComplaints,
    getComplaint,
    updateComplaintStatus,
    assignComplaint,
    getAssignedComplaints,
    getAllComplaints,
} = require("../controllers/complaintController.js");

const { authMiddleware } = require("../middleware/authMiddleware");

// Register complaint and process optional image attachments.
router.post(
    "/register",
    authMiddleware,
    uploadComplaintImages,
    registerComplaint
);
router.get("/myComplaints", authMiddleware, getMyComplaints);
router.get("/assigned-complaints", authMiddleware, getAssignedComplaints);
router.get("/all", authMiddleware, getAllComplaints);
router.get("/:id", authMiddleware, getComplaint);
router.patch("/:id/status", authMiddleware, updateComplaintStatus);
router.patch("/:id/assign", authMiddleware, assignComplaint);




module.exports = router;