
import { useEffect, useState, useMemo } from "react";
import {
    Link,
    useLocation,
    useParams,
} from "react-router-dom";

import api from "../services/api";
import "./ComplaintDetails.css";

// ==========================================
// COMPLAINT STATUS TIMELINE
// ==========================================

const timelineSteps = [
    {
        status: "REPORTED",
        label: "Reported",
        description: "Your complaint has been submitted.",
    },
    {
        status: "UNDER_REVIEW",
        label: "Under Review",
        description: "The administration is reviewing your complaint.",
    },
    {
        status: "ASSIGNED",
        label: "Assigned",
        description: "A worker has been assigned to your complaint.",
    },
    {
        status: "IN_PROGRESS",
        label: "In Progress",
        description: "Work is underway to resolve the issue.",
    },
    {
        status: "RESOLVED",
        label: "Resolved",
        description: "The worker has marked the issue as resolved.",
    },
    {
        status: "VERIFIED",
        label: "Verified",
        description: "The resolution has been verified.",
    },
];

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function getTimelineProgress(status) {
    if (status === "REOPENED") {
        return timelineSteps.findIndex(
            (step) => step.status === "UNDER_REVIEW"
        );
    }

    return timelineSteps.findIndex(
        (step) => step.status === status
    );
}

function formatDate(date) {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "Not available";
    }

    return parsedDate.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
}

function formatStatus(status) {
    return status?.replaceAll("_", " ") || "Not available";
}

function getLocationText(location) {
    if (!location) return "Not available";

    if (typeof location === "string") {
        return location;
    }

    if (typeof location === "object") {
        return (
            location.address ||
            location.city ||
            location.formattedAddress ||
            "Not available"
        );
    }

    return "Not available";
}

// Supports both old string image URLs and newer
// Cloudinary image objects containing { url, publicId }.
function getImageUrl(image) {
    if (typeof image === "string") {
        return image;
    }

    return image?.url || "";
}

// ==========================================
// MAIN COMPONENT
// ==========================================

function ComplaintDetails() {
    const { id } = useParams();
    const routerLocation = useLocation();

    // ==========================================
    // STATES
    // ==========================================

    const [complaint, setComplaint] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [currentUser, setCurrentUser] = useState(null);

    // Admin review
    const [reviewing, setReviewing] = useState(false);
    const [reviewError, setReviewError] = useState("");
    const [reviewSuccess, setReviewSuccess] = useState("");

    // Additional image uploads
    const [selectedImages, setSelectedImages] = useState([]);
    const [uploadingImages, setUploadingImages] = useState(false);
    const [imageUploadError, setImageUploadError] = useState("");
    const [imageUploadSuccess, setImageUploadSuccess] = useState("");

    // ==========================================
    // 1. DETERMINE RETURN DASHBOARD
    // ==========================================

    // Prefer the dashboard explicitly supplied by the
    // page that opened this complaint.
    //
    // Otherwise use the logged-in user's role.

    const backPath = useMemo(() => {
        const requestedPath = routerLocation.state?.from;

        if (
            ["/dashboard", "/worker", "/admin"].includes(requestedPath)
        ) {
            return requestedPath;
        }

        switch (currentUser?.role) {
            case "ADMIN":
                return "/admin";

            case "WORKER":
                return "/worker";

            case "CITIZEN":
            default:
                return "/dashboard";
        }
    }, [routerLocation.state, currentUser]);

    const isAdminView = backPath === "/admin";

    // ==========================================
    // 2. FETCH COMPLAINT DETAILS
    // ==========================================

    useEffect(() => {
        let isActive = true;

        const fetchComplaint = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await api.get(`/complaints/${id}`);

                if (isActive) {
                    setComplaint(response.data.complaint);
                }
            } catch (err) {
                console.error("Complaint fetch error:", err);

                if (isActive) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to load complaint details."
                    );
                }
            } finally {
                if (isActive) {
                    setLoading(false);
                }
            }
        };

        fetchComplaint();

        return () => {
            isActive = false;
        };
    }, [id]);

    // ==========================================
    // 3. FETCH LOGGED-IN USER
    // ==========================================

    useEffect(() => {
        let isActive = true;

        const fetchCurrentUser = async () => {
            try {
                const response = await api.get("/auth/me");

                if (isActive) {
                    setCurrentUser(response.data.user);
                }
            } catch (err) {
                console.error("Unable to fetch current user:", err);
            }
        };

        fetchCurrentUser();

        return () => {
            isActive = false;
        };
    }, []);

    // ==========================================
    // 4. ADMIN REVIEW ACTION
    // ==========================================

    const handleReviewComplaint = async () => {
        if (!complaint || complaint.status !== "REPORTED") {
            return;
        }

        try {
            setReviewing(true);
            setReviewError("");
            setReviewSuccess("");

            await api.patch(`/complaints/${id}/status`, {
                status: "UNDER_REVIEW",
            });

            setComplaint((previous) => ({
                ...previous,
                status: "UNDER_REVIEW",
            }));

            setReviewSuccess(
                "Complaint successfully moved to Under Review."
            );
        } catch (err) {
            setReviewError(
                err.response?.data?.message ||
                "Unable to review this complaint."
            );
        } finally {
            setReviewing(false);
        }
    };

    // ==========================================
    // 5. SELECT ADDITIONAL IMAGES
    // ==========================================

    const handleImageSelection = (event) => {
        const files = Array.from(event.target.files || []);

        setImageUploadError("");
        setImageUploadSuccess("");

        const existingCount = complaint?.images?.length || 0;
        const remainingSlots =
            5 - existingCount - selectedImages.length;

        if (remainingSlots <= 0) {
            setImageUploadError(
                "Maximum 5 images are allowed per complaint."
            );

            event.target.value = "";
            return;
        }

        const validTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];

        const validFiles = [];

        for (const file of files) {
            if (!validTypes.includes(file.type)) {
                setImageUploadError(
                    "Only JPG, PNG and WEBP images are allowed."
                );
                continue;
            }

            if (file.size > 5 * 1024 * 1024) {
                setImageUploadError(
                    `${file.name} exceeds the 5 MB size limit.`
                );
                continue;
            }

            validFiles.push(file);
        }

        const availableFiles = validFiles.slice(0, remainingSlots);

        if (validFiles.length > remainingSlots) {
            setImageUploadError(
                `You can select only ${remainingSlots} more image(s).`
            );
        }

        setSelectedImages((previous) => [
            ...previous,
            ...availableFiles,
        ]);

        event.target.value = "";
    };

    // ==========================================
    // 6. REMOVE SELECTED IMAGE
    // ==========================================

    const handleRemoveImage = (indexToRemove) => {
        setSelectedImages((previous) =>
            previous.filter((_, index) => index !== indexToRemove)
        );
    };

    // ==========================================
    // 7. UPLOAD ADDITIONAL IMAGES
    // ==========================================

    const handleUploadImages = async () => {
        if (selectedImages.length === 0) {
            setImageUploadError("Please select at least one image.");
            return;
        }

        try {
            setUploadingImages(true);
            setImageUploadError("");
            setImageUploadSuccess("");

            const formData = new FormData();

            selectedImages.forEach((image) => {
                formData.append("images", image);
            });

            await api.post(
                `/complaints/${id}/images`,
                formData
            );

            // Fetch the latest populated complaint after upload.
            const response = await api.get(`/complaints/${id}`);

            setComplaint(response.data.complaint);
            setSelectedImages([]);

            setImageUploadSuccess(
                "Additional images uploaded successfully."
            );
        } catch (err) {
            console.error("Image upload error:", err);

            setImageUploadError(
                err.response?.data?.message ||
                "Unable to upload images. Please try again."
            );
        } finally {
            setUploadingImages(false);
        }
    };

    // ==========================================
    // 8. PREVIEW IMAGE URLS
    // ==========================================

    const selectedImagePreviews = useMemo(() => {
        return selectedImages.map((image) => ({
            file: image,
            url: URL.createObjectURL(image),
        }));
    }, [selectedImages]);

    useEffect(() => {
        return () => {
            selectedImagePreviews.forEach((preview) => {
                URL.revokeObjectURL(preview.url);
            });
        };
    }, [selectedImagePreviews]);

    // ==========================================
    // 9. LOADING AND ERROR STATES
    // ==========================================

    if (loading) {
        return (
            <main className="details-page">
                <p className="details-message">
                    Loading complaint details...
                </p>
            </main>
        );
    }

    if (error) {
        return (
            <main className="details-page">
                <p className="details-error" role="alert">
                    {error}
                </p>

                <Link
                    to={backPath}
                    className="details-back-link"
                >
                    ← Back to Dashboard
                </Link>
            </main>
        );
    }

    if (!complaint) {
        return null;
    }

    // ==========================================
    // 10. DERIVED COMPLAINT INFORMATION
    // ==========================================

    const currentProgress = getTimelineProgress(complaint.status);

    const complaintImages = Array.isArray(complaint.images)
        ? complaint.images.map(getImageUrl).filter(Boolean)
        : [];

    const reporter =
        complaint.reportedBy &&
        typeof complaint.reportedBy === "object"
            ? complaint.reportedBy
            : null;

    const assignedWorker =
        complaint.assignedTo &&
        typeof complaint.assignedTo === "object"
            ? complaint.assignedTo
            : null;

    const canReview =
        isAdminView && complaint.status === "REPORTED";

    const isComplaintOwner =
        currentUser?.role === "CITIZEN" &&
        String(currentUser?.id) === String(reporter?._id);

    const remainingImageSlots = Math.max(
        0,
        5 - complaintImages.length
    );

    // ==========================================
    // 11. COMPLAINT DETAILS UI
    // ==========================================

    return (
        <main className="details-page">

            {/* PAGE HEADER */}
            <header className="details-header">

                <Link to={backPath} className="details-brand">
                    Civic<span>Social</span>
                </Link>

                <Link
                    to={backPath}
                    className="details-back-link"
                >
                    ← Back to Dashboard
                </Link>

            </header>

            {/* COMPLAINT INFORMATION */}
            <section className="details-card">

                <p className="details-eyebrow">
                    COMPLAINT DETAILS
                </p>

                <div className="details-title-row">

                    <h1>{complaint.title}</h1>

                    <span
                        className={`details-status status-${complaint.status.toLowerCase()}`}
                    >
                        {formatStatus(complaint.status)}
                    </span>

                </div>

                <div className="details-field">
                    <h2>Description</h2>
                    <p>{complaint.description}</p>
                </div>

                <div className="details-grid">

                    <div className="details-field">
                        <h2>Category</h2>
                        <p>
                            {formatStatus(complaint.category)}
                        </p>
                    </div>

                    <div className="details-field">
                        <h2>Location</h2>
                        <p>
                            {getLocationText(complaint.location)}
                        </p>
                    </div>

                    <div className="details-field">
                        <h2>Reported on</h2>
                        <p>{formatDate(complaint.createdAt)}</p>
                    </div>

                    <div className="details-field">
                        <h2>Priority</h2>
                        <p>{complaint.priority || "MEDIUM"}</p>
                    </div>

                </div>

            </section>

            {/* SUBMITTED IMAGES */}
            <section className="details-card details-images-section">

                <p className="details-eyebrow">
                    ATTACHMENTS
                </p>

                <h2>Submitted Images</h2>

                {complaintImages.length > 0 ? (

                    <div className="details-images-grid">

                        {complaintImages.map((image, index) => (

                            <a
                                href={image}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="details-image-link"
                                key={`${image}-${index}`}
                            >
                                <img
                                    src={image}
                                    alt={`Complaint attachment ${index + 1}`}
                                    loading="lazy"
                                />

                                <span>View image</span>
                            </a>

                        ))}

                    </div>

                ) : (

                    <p className="details-empty">
                        No images were attached to this complaint.
                    </p>

                )}

                {/* CITIZEN IMAGE UPLOAD */}
                {isComplaintOwner && (

                    <div className="additional-images-section">

                        <div className="additional-images-heading">

                            <h3>Add More Images</h3>

                            <p>
                                You can upload {remainingImageSlots} more
                                image(s). Maximum 5 images per complaint.
                            </p>

                        </div>

                        {remainingImageSlots > 0 ? (
                            <>

                                <label
                                    htmlFor="additional-images"
                                    className="additional-images-label"
                                >
                                    + Select Images
                                </label>

                                <input
                                    id="additional-images"
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    multiple
                                    onChange={handleImageSelection}
                                    disabled={uploadingImages}
                                    hidden
                                />

                                {/* IMAGE PREVIEWS */}
                                {selectedImagePreviews.length > 0 && (

                                    <div className="additional-images-preview">

                                        {selectedImagePreviews.map(
                                            (preview, index) => (

                                                <div
                                                    className="additional-image-item"
                                                    key={`${preview.file.name}-${index}`}
                                                >

                                                    <img
                                                        src={preview.url}
                                                        alt={`New image ${index + 1}`}
                                                    />

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleRemoveImage(index)
                                                        }
                                                        disabled={uploadingImages}
                                                        aria-label="Remove selected image"
                                                    >
                                                        ×
                                                    </button>

                                                    <span>
                                                        {preview.file.name}
                                                    </span>

                                                </div>

                                            )
                                        )}

                                    </div>

                                )}

                                {selectedImages.length > 0 && (

                                    <button
                                        type="button"
                                        className="additional-images-upload-button"
                                        onClick={handleUploadImages}
                                        disabled={uploadingImages}
                                    >
                                        {uploadingImages
                                            ? "Uploading Images..."
                                            : `Upload ${selectedImages.length} Image(s)`
                                        }
                                    </button>

                                )}

                            </>
                        ) : (

                            <p className="details-empty">
                                You have reached the maximum limit of 5 images.
                            </p>

                        )}

                        {imageUploadError && (
                            <p className="details-error" role="alert">
                                {imageUploadError}
                            </p>
                        )}

                        {imageUploadSuccess && (
                            <p className="details-success" role="status">
                                {imageUploadSuccess}
                            </p>
                        )}

                    </div>

                )}

            </section>

            {/* PEOPLE INVOLVED */}
            <section className="details-card">

                <p className="details-eyebrow">
                    REPORT INFORMATION
                </p>

                <h2>People Involved</h2>

                <div className="details-grid">

                    <div className="details-field">

                        <h2>Reported by</h2>

                        <p>
                            {reporter?.name ||
                                "Reporter information unavailable"}
                        </p>

                        {reporter?.email && (
                            <p className="details-secondary">
                                {reporter.email}
                            </p>
                        )}

                    </div>

                    <div className="details-field">

                        <h2>Assigned worker</h2>

                        <p>
                            {assignedWorker?.name || "Not assigned"}
                        </p>

                        {assignedWorker?.email && (
                            <p className="details-secondary">
                                {assignedWorker.email}
                            </p>
                        )}

                    </div>

                </div>

            </section>

            {/* ADMIN REVIEW */}
            {isAdminView && (

                <section className="details-card details-admin-review">

                    <p className="details-eyebrow">
                        ADMINISTRATION
                    </p>

                    <h2>Complaint Review</h2>

                    {canReview ? (
                        <>

                            <p>
                                Review the submitted information before
                                moving this complaint into the review stage.
                            </p>

                            {reviewError && (
                                <p className="details-error" role="alert">
                                    {reviewError}
                                </p>
                            )}

                            <button
                                type="button"
                                className="details-review-button"
                                onClick={handleReviewComplaint}
                                disabled={reviewing}
                            >
                                {reviewing
                                    ? "Processing..."
                                    : "Approve for Review"
                                }
                            </button>

                        </>
                    ) : (

                        <p className="details-empty">
                            {complaint.status === "UNDER_REVIEW"
                                ? "This complaint is already under review."
                                : "No review action is available for the current status."
                            }
                        </p>

                    )}

                    {reviewSuccess && (
                        <p className="details-success" role="status">
                            {reviewSuccess}
                        </p>
                    )}

                </section>

            )}

            {/* COMPLAINT TIMELINE */}
            <section className="details-card details-timeline">

                <p className="details-eyebrow">
                    TRACK YOUR ISSUE
                </p>

                <h2>Complaint Progress</h2>

                {complaint.status === "REOPENED" && (
                    <p className="timeline-reopened">
                        This complaint has been reopened and requires
                        further attention.
                    </p>
                )}

                <div className="timeline-list">

                    {timelineSteps.map((step, index) => {

                        const completed = index <= currentProgress;
                        const current = index === currentProgress;

                        return (

                            <div
                                className={`timeline-step ${
                                    completed ? "completed" : ""
                                } ${current ? "current" : ""}`}
                                key={step.status}
                            >

                                <div className="timeline-marker">
                                    {completed ? "✓" : index + 1}
                                </div>

                                <div className="timeline-content">

                                    <h3>{step.label}</h3>

                                    <p>{step.description}</p>

                                    {current && (
                                        <span className="timeline-current-label">
                                            Current Status
                                        </span>
                                    )}

                                </div>

                            </div>

                        );
                    })}

                </div>

            </section>

        </main>
    );
}

export default ComplaintDetails;
