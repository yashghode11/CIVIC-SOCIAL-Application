import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import "./WorkerDashboard.css";

function WorkerDashboard() {
    const [complaints, setComplaints] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [updatingId, setUpdatingId] = useState("");
    const [actionMessage, setActionMessage] = useState("");

    const fetchAssignedComplaints = async () => {
        try {
            setError("");

            const response = await api.get(
                "/complaints/assigned-complaints"
            );

            setComplaints(response.data.complaints || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load assigned complaints."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAssignedComplaints();
    }, []);

    const handleStatusUpdate = async (complaintId, status) => {
        setUpdatingId(complaintId);
        setActionMessage("");
        setError("");

        try {
            await api.patch(`/complaints/${complaintId}/status`, {
                status,
            });

            setComplaints((previous) =>
                previous.map((complaint) =>
                    complaint._id === complaintId
                        ? { ...complaint, status }
                        : complaint
                )
            );

            setActionMessage(
                `Complaint status updated to ${status.replaceAll("_", " ")}.`
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update complaint status."
            );
        } finally {
            setUpdatingId("");
        }
    };

    const assignedCount = complaints.filter(
        (complaint) => complaint.status === "ASSIGNED"
    ).length;

    const inProgressCount = complaints.filter(
        (complaint) => complaint.status === "IN_PROGRESS"
    ).length;

    const resolvedCount = complaints.filter(
        (complaint) => complaint.status === "RESOLVED"
    ).length;

    return (
        <main className="worker-dashboard">
            <header className="worker-header">
                <Link to="/" className="worker-brand">
                    Civic<span>Social</span>
                </Link>

                <span className="worker-role">
                    Worker Dashboard
                </span>
            </header>

            <section className="worker-content">
                <div className="worker-heading">
                    <p className="worker-eyebrow">WORKER PORTAL</p>

                    <h1>My Assigned Complaints</h1>

                    <p>
                        View your assigned civic issues and track your work.
                    </p>
                </div>

                <div className="worker-stats">
                    <article className="worker-stat">
                        <p>Assigned</p>
                        <h2>{assignedCount}</h2>
                    </article>

                    <article className="worker-stat">
                        <p>In progress</p>
                        <h2>{inProgressCount}</h2>
                    </article>

                    <article className="worker-stat">
                        <p>Resolved</p>
                        <h2>{resolvedCount}</h2>
                    </article>
                </div>

                {actionMessage && (
                    <p className="worker-message" role="status">
                        {actionMessage}
                    </p>
                )}

                {error && (
                    <p className="worker-error" role="alert">
                        {error}
                    </p>
                )}

                <section className="worker-complaints-section">
                    <div className="worker-section-heading">
                        <h2>Your work</h2>
                        <span>
                            {complaints.length} complaints
                        </span>
                    </div>

                    {loading ? (
                        <p className="worker-message">
                            Loading your complaints...
                        </p>
                    ) : complaints.length === 0 ? (
                        <p className="worker-message">
                            No complaints have been assigned to you yet.
                        </p>
                    ) : (
                        <div className="worker-complaint-list">
                            {complaints.map((complaint) => (
                                <article
                                    className="worker-complaint-card"
                                    key={complaint._id}
                                >
                                    <div className="worker-card-heading">
                                        <div>
                                            <h3>{complaint.title}</h3>
                                            <p>{complaint.category}</p>
                                        </div>

                                        <span
                                            className={`worker-status status-${complaint.status.toLowerCase()}`}
                                        >
                                            {complaint.status.replaceAll(
                                                "_",
                                                " "
                                            )}
                                        </span>
                                    </div>

                                    <p className="worker-description">
                                        {complaint.description}
                                    </p>

                                    <div className="worker-card-details">
                                        <p>
                                            <strong>Location:</strong>{" "}
                                            {complaint.location}
                                        </p>

                                        <p>
                                            <strong>Priority:</strong>{" "}
                                            {complaint.priority || "MEDIUM"}
                                        </p>

                                        <p>
                                            <strong>Reported by:</strong>{" "}
                                            {complaint.reportedBy?.name ||
                                                "Unknown"}
                                        </p>
                                    </div>

                                    <div className="worker-card-actions">
                                        {complaint.status === "ASSIGNED" && (
                                            <button
                                                type="button"
                                                className="worker-action-button"
                                                disabled={
                                                    updatingId === complaint._id
                                                }
                                                onClick={() =>
                                                    handleStatusUpdate(
                                                        complaint._id,
                                                        "IN_PROGRESS"
                                                    )
                                                }
                                            >
                                                {updatingId === complaint._id
                                                    ? "Updating..."
                                                    : "Start Work"}
                                            </button>
                                        )}

                                        {complaint.status === "IN_PROGRESS" && (
                                            <button
                                                type="button"
                                                className="worker-action-button"
                                                disabled={
                                                    updatingId === complaint._id
                                                }
                                                onClick={() =>
                                                    handleStatusUpdate(
                                                        complaint._id,
                                                        "RESOLVED"
                                                    )
                                                }
                                            >
                                                {updatingId === complaint._id
                                                    ? "Updating..."
                                                    : "Mark as Resolved"}
                                            </button>
                                        )}

                                        <Link
                                            to={`/complaints/${complaint._id}`}
                                            className="worker-view-link"
                                        >
                                            View complaint details
                                        </Link>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            </section>
        </main>
    );
}

export default WorkerDashboard;