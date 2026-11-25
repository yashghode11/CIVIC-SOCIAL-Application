
const multer = require("multer");

// ==========================================
// IMAGE UPLOAD VALIDATION
// ==========================================

const allowedMimeTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
];

const storage = multer.memoryStorage();

const fileFilter = (req, file, callback) => {
    if (allowedMimeTypes.includes(file.mimetype)) {
        return callback(null, true);
    }

    callback(
        new Error("Only JPG, PNG and WEBP images are allowed.")
    );
};

// ==========================================
// MULTER CONFIGURATION
// Maximum 5 images, 5 MB per image.
// ==========================================

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 5,
    },
});

// ==========================================
// HANDLE MULTER ERRORS
// ==========================================

const uploadComplaintImages = (req, res, next) => {
    upload.array("images", 5)(req, res, (error) => {
        if (!error) {
            return next();
        }

        if (error instanceof multer.MulterError) {
            if (error.code === "LIMIT_FILE_SIZE") {
                return res.status(400).json({
                    message: "Each image must be 5 MB or smaller.",
                });
            }

            if (error.code === "LIMIT_FILE_COUNT") {
                return res.status(400).json({
                    message: "You can upload a maximum of 5 images.",
                });
            }

            return res.status(400).json({
                message: error.message,
            });
        }

        return res.status(400).json({
            message: error.message || "Image upload validation failed.",
        });
    });
};

module.exports = uploadComplaintImages;
