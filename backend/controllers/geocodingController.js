
const {
    reverseGeocode,
    searchAddress
} = require("../services/geocodingService");

const getAddressFromCoordinates = async (req, res) => {
    try {
        const latitude = Number(req.query.lat);
        const longitude = Number(req.query.lng);

        if (
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||
            latitude < -90 ||
            latitude > 90 ||
            longitude < -180 ||
            longitude > 180
        ) {
            return res.status(400).json({
                message: "Please provide valid latitude and longitude."
            });
        }

        const result = await reverseGeocode(latitude, longitude);

        return res.status(200).json({
            message: "Address retrieved successfully.",
            location: result
        });

    } catch (error) {
        console.error("Reverse geocoding error:", error.message);

        return res.status(502).json({
            message: "Unable to retrieve the address. Please try again."
        });
    }
};

const searchLocation = async (req, res) => {
    try {
        const query = req.query.q;

        if (
            typeof query !== "string" ||
            !query.trim() ||
            query.trim().length < 3 ||
            query.trim().length > 150
        ) {
            return res.status(400).json({
                message: "Please enter a valid address or landmark."
            });
        }

        const results = await searchAddress(query.trim());

        return res.status(200).json({
            message: "Locations retrieved successfully.",
            results
        });

    } catch (error) {
        console.error("Location search error:", error.message);

        return res.status(502).json({
            message: "Unable to search for this location. Please try again."
        });
    }
};

module.exports = {
    getAddressFromCoordinates,
    searchLocation
};
