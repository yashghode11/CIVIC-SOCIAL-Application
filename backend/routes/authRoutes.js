
const express = require("express");
const router = express.Router();

const {
    registerUser,
    loginUser,
    getCurrentUser,
    logoutUser,
} = require("../controllers/authController.js");

const {
    authMiddleware,
} = require("../middleware/authMiddleware.js");

router.post("/register", registerUser);

router.post("/login", loginUser);

router.get("/me", authMiddleware, getCurrentUser);

router.post("/logout", logoutUser);

module.exports = router;
