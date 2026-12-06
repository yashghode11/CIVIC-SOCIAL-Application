
const express = require("express");
const router = express.Router();

const { getWorkers } = require("../controllers/userController.js");

const {
    authMiddleware,
    authorizeRoles,
} = require("../middleware/authMiddleware.js");

router.get(
    "/workers",
    authMiddleware,
    authorizeRoles("ADMIN"),
    getWorkers
);

module.exports = router;
