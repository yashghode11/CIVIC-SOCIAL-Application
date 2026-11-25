
const path = require("path");
const dotenv = require("dotenv");

// Load environment variables from the backend folder
dotenv.config({
    path: path.resolve(__dirname, "../.env"),
});

const cloudinary = require("cloudinary").v2;

// Configure Cloudinary using environment variables
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Verify configuration without exposing sensitive credentials
const config = cloudinary.config();

const isConfigured =
    Boolean(config.cloud_name) &&
    Boolean(config.api_key) &&
    Boolean(config.api_secret);

console.log("Cloudinary configuration:", {
    cloudName: Boolean(config.cloud_name),
    apiKey: Boolean(config.api_key),
    apiSecret: Boolean(config.api_secret),
});

if (!isConfigured) {
    console.error(
        "Cloudinary configuration failed. Check your environment variables."
    );
}

module.exports = cloudinary;
