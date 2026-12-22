
const multer = require("multer");

// ==========================================
// ALLOWED IMAGE TYPES
// ==========================================

const allowedMimeTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
];

// ==========================================
// MULTER CONFIGURATION
// ==========================================

const storage = multer.memoryStorage();

const fileFilter = (req, file, callback) => {
    if (!allowedMimeTypes.includes(file.mimetype)) {
        return callback(
            new Error("Only JPG, PNG and WEBP images are allowed.")
        );
    }

    callback(null, true);
};

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 5,
    },
});

// ==========================================
// VALIDATE ACTUAL FILE SIGNATURES
// file-type v22 uses ESM imports.
// ==========================================

const validateImageSignatures = async (files) => {
    const { fileTypeFromBuffer } = await import("file-type");

    for (const file of files) {
        const detectedType = await fileTypeFromBuffer(file.buffer);

        if (!detectedType) {
            throw new Error(
                "Invalid image file. Please upload a valid JPG, PNG or WEBP image."
            );
        }

        if (
            !allowedMimeTypes.includes(detectedType.mime) ||
            detectedType.mime !== file.mimetype
        ) {
            throw new Error(
                "Image content does not match its file type. Only valid JPG, PNG and WEBP images are allowed."
            );
        }
    }
};

// ==========================================
// HANDLE UPLOAD AND VALIDATION ERRORS
// ==========================================

const uploadComplaintImages = (req, res, next) => {
    upload.array("images", 5)(req, res, async (error) => {
        if (error) {
            if (error instanceof multer.MulterError) {
                if (error.code === "LIMIT_FILE_SIZE") {
                    return res.status(400).json({
                        message: "Each image must be 5 MB or smaller.",
                    });
                }

                if (
                    error.code === "LIMIT_FILE_COUNT" ||
                    error.code === "LIMIT_UNEXPECTED_FILE"
                ) {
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
        }

        try {
            if (req.files && req.files.length > 0) {
                await validateImageSignatures(req.files);
            }

            next();
        } catch (validationError) {
            return res.status(400).json({
                message:
                    validationError.message ||
                    "Image upload validation failed.",
            });
        }
    });
};

module.exports = uploadComplaintImages;
