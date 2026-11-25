const express = require("express");
const router = express.Router();

const { getWorkers } = require("../controllers/userController.js");
const { authMiddleware } = require("../middleware/authMiddleware.js");

router.get("/workers", authMiddleware, getWorkers);

module.exports = router;