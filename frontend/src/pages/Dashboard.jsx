
import { Link } from "react-router-dom";
import "./Dashboard.css";
import { useEffect, useState } from "react";
import api from "../services/api";

function Dashboard() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const fetchComplaints = async () => {
    try {
      setError("");
      const response = await api.get("/complaints/myComplaints");
      setComplaints(response.data.complaints || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load your complaints."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  // Citizen verifies or reopens a resolved complaint
  const handleStatusUpdate = async (complaintId, status) => {
    setUpdatingId(complaintId);
    setError("");
    setActionMessage("");

    try {
      await api.patch(`/complaints/${complaintId}/status`, {
        status: status,
      });

      setComplaints((previousComplaints) =>
        previousComplaints.map((complaint) =>
          complaint._id === complaintId
            ? { ...complaint, status }
            : complaint
        )
      );

      setActionMessage(
        status === "VERIFIED"
          ? "Resolution verified successfully!"
          : "Complaint reopened successfully!"
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update complaint status."
      );
    } finally {
      setUpdatingId("");
    }
  };

  const totalReports = complaints.length;

  const inProgressReports = complaints.filter((complaint) =>
    ["REPORTED", "UNDER_REVIEW", "ASSIGNED", "IN_PROGRESS", "REOPENED"].includes(
      complaint.status
    )
  ).length;

  const resolvedReports = complaints.filter((complaint) =>
    ["RESOLVED", "VERIFIED"].includes(complaint.status)
  ).length;

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <Link to="/" className="dashboard-brand">
          Civic<span>Social</span>
        </Link>

        <span className="dashboard-role">Citizen Portal</span>
      </header>

      <section className="dashboard-content">
        <div className="dashboard-welcome">
          <div>
            <p className="dashboard-eyebrow">CITIZEN DASHBOARD</p>
            <h1>Your community, your voice.</h1>
            <p>
              Report local issues and keep track of their progress, all in one
              place.
            </p>
          </div>

          <Link to="/complaints/new" className="dashboard-primary-button">
            + Report an Issue
          </Link>
        </div>

        <div className="dashboard-stats">
          <article className="dashboard-stat">
            <span>Total Reports</span>
            <h2>{totalReports}</h2>
          </article>

          <article className="dashboard-stat">
            <span>In Progress</span>
            <h2>{inProgressReports}</h2>
          </article>

          <article className="dashboard-stat">
            <span>Resolved</span>
            <h2>{resolvedReports}</h2>
          </article>
        </div>

        <section className="dashboard-complaints">
          <div className="dashboard-section-heading">
            <div>
              <h2>Your Reports</h2>
              <p>Follow the progress of your reported issues.</p>
            </div>
          </div>

          {actionMessage && (
            <p className="dashboard-success" role="status">
              {actionMessage}
            </p>
          )}

          {error && (
            <p className="dashboard-error" role="alert">
              {error}
            </p>
          )}

          {loading ? (
            <div className="dashboard-empty">
              <p>Loading your complaints...</p>
            </div>
          ) : complaints.length === 0 ? (
            <div className="dashboard-empty">
              <h3>No reports yet</h3>
              <p>
                Report your first civic issue to start tracking its progress.
              </p>
              <Link to="/complaints/new">Report your first issue</Link>
            </div>
          ) : (
            <div className="complaints-list">
              {complaints.map((complaint) => (
                <article className="complaint-item" key={complaint._id}>
                  <div className="complaint-item-main">
                    <h3>
                      <Link to={`/complaints/${complaint._id}`}>
                        {complaint.title}
                      </Link>
                    </h3>

                    <p>{complaint.description}</p>
                    <span>{complaint.category}</span>
                  </div>

                  <div className="complaint-item-meta">
                    <span
                      className={`status status-${complaint.status.toLowerCase()}`}
                    >
                      {complaint.status.replaceAll("_", " ")}
                    </span>

                    <p>{complaint.location}</p>

                    <small>
                      {complaint.createdAt
                        ? new Date(
                            complaint.createdAt
                          ).toLocaleDateString()
                        : ""}
                    </small>

                    {complaint.status === "RESOLVED" && (
                      <div className="complaint-actions">
                        <button
                          type="button"
                          disabled={updatingId === complaint._id}
                          onClick={() =>
                            handleStatusUpdate(
                              complaint._id,
                              "VERIFIED"
                            )
                          }
                        >
                          {updatingId === complaint._id
                            ? "Updating..."
                            : "Verify Resolution"}
                        </button>

                        <button
                          type="button"
                          disabled={updatingId === complaint._id}
                          onClick={() =>
                            handleStatusUpdate(
                              complaint._id,
                              "REOPENED"
                            )
                          }
                        >
                          Reopen Complaint
                        </button>
                      </div>
                    )}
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

export default Dashboard;
