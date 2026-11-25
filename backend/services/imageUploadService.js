
const cloudinary = require("../config/cloudinary");
const { Readable } = require("stream");

// ==========================================
// UPLOAD IMAGE TO CLOUDINARY
// ==========================================

const uploadImage = (fileBuffer) => {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: "civic-social/complaints",
                resource_type: "image",
            },
            (error, result) => {
    if (error) {
        console.error("Cloudinary upload error:", error);
        return reject(error);
    }

    resolve({
        url: result.secure_url,
        publicId: result.public_id,
    });
}
        );

        Readable.from([fileBuffer]).pipe(uploadStream);
    });
};

// ==========================================
// DELETE IMAGE FROM CLOUDINARY
// Used for cleanup if complaint registration fails.
// ==========================================

const deleteImage = async (publicId) => {
    if (!publicId) return;

    return cloudinary.uploader.destroy(publicId, {
        resource_type: "image",
    });
};

module.exports = {
    uploadImage,
    deleteImage,
};
