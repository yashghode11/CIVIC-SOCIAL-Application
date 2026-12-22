
const express = require("express");
const router = express.Router();

const {
    getAddressFromCoordinates,
    searchLocation
} = require("../controllers/geocodingController");

const {
    authMiddleware
} = require("../middleware/authMiddleware");

router.get("/reverse", authMiddleware, getAddressFromCoordinates);

router.get("/search", authMiddleware, searchLocation);

module.exports = router;
