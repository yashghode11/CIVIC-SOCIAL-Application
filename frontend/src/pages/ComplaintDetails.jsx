
import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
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

// Find the current position in the complaint timeline.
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

// Format dates consistently and safely.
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

// ==========================================
// MAIN COMPONENT
// ==========================================

function ComplaintDetails() {
    const { id } = useParams();
    const location = useLocation();

    // Return to the page from which the complaint was opened.
    const backPath = location.state?.from || "/dashboard";
    const isAdminView = backPath === "/admin";

    // Complaint data and loading states.
    const [complaint, setComplaint] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Admin review action states.
    const [reviewing, setReviewing] = useState(false);
    const [reviewError, setReviewError] = useState("");
    const [reviewSuccess, setReviewSuccess] = useState("");

    // ==========================================
    // 1. FETCH COMPLAINT DETAILS
    // ==========================================

    useEffect(() => {
        let isActive = true;

        const fetchComplaint = async () => {
            setLoading(true);
            setError("");

            try {
                const response = await api.get(`/complaints/${id}`);

                if (isActive) {
                    setComplaint(response.data.complaint);
                }
            } catch (err) {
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

        // Avoid updating state if the component unmounts.
        return () => {
            isActive = false;
        };
    }, [id]);

    // ==========================================
    // 2. ADMIN REVIEW ACTION
    // Move a reported complaint into review.
    // ==========================================

    const handleReviewComplaint = async () => {
        if (!complaint || complaint.status !== "REPORTED") {
            return;
        }

        setReviewing(true);
        setReviewError("");
        setReviewSuccess("");

        try {
            await api.patch(`/complaints/${id}/status`, {
                status: "UNDER_REVIEW",
            });

            // Update the displayed complaint without refetching.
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
    // 3. LOADING AND ERROR STATES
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

                <Link to={backPath} className="details-back-link">
                    ← Back to Dashboard
                </Link>
            </main>
        );
    }

    if (!complaint) {
        return null;
    }

    // ==========================================
    // 4. DERIVED COMPLAINT INFORMATION
    // ==========================================

    const currentProgress = getTimelineProgress(complaint.status);

    // Only show valid image URLs.
    const complaintImages = Array.isArray(complaint.images)
        ? complaint.images.filter(
            (image) => typeof image === "string" && image.trim() !== ""
        )
        : [];

    // Reporter and assigned worker may be populated objects.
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

    // ==========================================
    // 5. COMPLAINT DETAILS UI
    // ==========================================

    return (
        <main className="details-page">

            {/* Page header */}
            <header className="details-header">
                <Link to="/" className="details-brand">
                    Civic<span>Social</span>
                </Link>

                <Link
                    to={backPath}
                    className="details-back-link"
                >
                    ← Back to Dashboard
                </Link>
            </header>

            {/* Main complaint information */}
            <section className="details-card">

                <p className="details-eyebrow">
                    COMPLAINT DETAILS
                </p>

                <div className="details-title-row">
                    <h1>{complaint.title}</h1>

                    <span
                        className={`details-status status-${complaint.status.toLowerCase()}`}
                    >
                        {complaint.status.replaceAll("_", " ")}
                    </span>
                </div>

                {/* Complaint description */}
                <div className="details-field">
                    <h2>Description</h2>
                    <p>{complaint.description}</p>
                </div>

                {/* Complaint metadata */}
                <div className="details-grid">

                    <div className="details-field">
                        <h2>Category</h2>
                        <p>
                            {complaint.category?.replaceAll("_", " ") || "Not available"}
                        </p>
                    </div>

                    <div className="details-field">
                        <h2>Location</h2>
                        <p>{complaint.location || "Not available"}</p>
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

            {/* Submitted complaint images */}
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
            </section>

            {/* Citizen and assigned worker information */}
            <section className="details-card">

                <p className="details-eyebrow">
                    REPORT INFORMATION
                </p>

                <h2>People Involved</h2>

                <div className="details-grid">

                    <div className="details-field">
                        <h2>Reported by</h2>
                        <p>
                            {reporter?.name || "Reporter information unavailable"}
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

            {/* Admin review action */}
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
                                    : "Approve for Review"}
                            </button>
                        </>
                    ) : (
                        <p className="details-empty">
                            {complaint.status === "UNDER_REVIEW"
                                ? "This complaint is already under review."
                                : "No review action is available for the current status."}
                        </p>
                    )}

                    {reviewSuccess && (
                        <p className="details-success" role="status">
                            {reviewSuccess}
                        </p>
                    )}
                </section>
            )}

            {/* Complaint progress timeline */}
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
