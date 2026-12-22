
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
    ArrowRight,
    CheckCircle2,
    Clock3,
    FileText,
    LogOut,
    MapPin,
    Plus,
    RefreshCw,
    Search,
    ShieldCheck,
    X,
    XCircle,
} from "lucide-react";

import api from "../services/api";
import "./Dashboard.css";

// ==========================================
// CONSTANTS
// ==========================================

const STATUS_OPTIONS = [
    "ALL",
    "REPORTED",
    "UNDER_REVIEW",
    "ASSIGNED",
    "IN_PROGRESS",
    "RESOLVED",
    "VERIFIED",
    "REOPENED",
];

// ==========================================
// HELPER FUNCTIONS
// ==========================================

const formatStatus = (status) => {
    return status?.replaceAll("_", " ") || "UNKNOWN";
};

const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
};


// ==========================================
// CITIZEN DASHBOARD
// ==========================================

function Dashboard() {
    const navigate = useNavigate();

    // Dashboard state
    const [complaints, setComplaints] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [updatingId, setUpdatingId] = useState(null);
    const [actionMessage, setActionMessage] = useState("");

    // Search and filters
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");

    // Logout state
    const [loggingOut, setLoggingOut] = useState(false);


    // ==========================================
    // VERIFY USER SESSION
    // ==========================================

    const verifySession = async () => {
        try {
            const response = await api.get("/auth/me");

            const user = response.data.user;

            if (!user || user.role !== "CITIZEN") {
                navigate("/", { replace: true });
                return false;
            }

            return true;

        } catch (err) {
            console.error("Session verification failed:", err);

            if (err.response?.status === 401) {
                navigate("/", { replace: true });
                return false;
            }

            setError(
                "Unable to verify your session. Please try again."
            );

            return false;
        }
    };


    // ==========================================
    // FETCH CITIZEN COMPLAINTS
    // ==========================================

    const fetchComplaints = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get(
                "/complaints/myComplaints"
            );

            setComplaints(
                response.data.complaints || []
            );

        } catch (err) {
            console.error("Failed to fetch complaints:", err);

            if (err.response?.status === 401) {
                navigate("/", { replace: true });
                return;
            }

            setError(
                err.response?.data?.message ||
                "Unable to load your complaints. Please try again."
            );

        } finally {
            setLoading(false);
        }
    };


    // ==========================================
    // LOGOUT USER
    // ==========================================

    const handleLogout = async () => {
        try {
            setLoggingOut(true);
            setError("");

            await api.post("/auth/logout");

            navigate("/", { replace: true });

        } catch (err) {
            console.error("Logout failed:", err);

            setError(
                err.response?.data?.message ||
                "Unable to logout. Please try again."
            );

        } finally {
            setLoggingOut(false);
        }
    };


    // ==========================================
    // INITIALIZE DASHBOARD
    // VERIFY SESSION BEFORE FETCHING COMPLAINTS
    // ==========================================

    useEffect(() => {
        let isMounted = true;

        const initializeDashboard = async () => {
            const isAuthenticated = await verifySession();

            if (!isMounted) return;

            if (isAuthenticated) {
                await fetchComplaints();
            } else {
                setLoading(false);
            }
        };

        initializeDashboard();

        return () => {
            isMounted = false;
        };
    }, []);


    // ==========================================
    // UPDATE COMPLAINT STATUS
    // ==========================================

    const handleStatusUpdate = async (
        complaintId,
        newStatus
    ) => {
        try {
            setUpdatingId(complaintId);
            setActionMessage("");
            setError("");

            await api.patch(
                `/complaints/${complaintId}/status`,
                {
                    status: newStatus,
                }
            );

            setComplaints((previous) =>
                previous.map((complaint) =>
                    complaint._id === complaintId
                        ? {
                            ...complaint,
                            status: newStatus,
                        }
                        : complaint
                )
            );

            setActionMessage(
                newStatus === "VERIFIED"
                    ? "Resolution verified successfully."
                    : "Complaint reopened successfully."
            );

        } catch (err) {
            console.error("Status update failed:", err);

            if (err.response?.status === 401) {
                navigate("/", { replace: true });
                return;
            }

            setError(
                err.response?.data?.message ||
                "Unable to update complaint status."
            );

        } finally {
            setUpdatingId(null);
        }
    };


    // ==========================================
    // FILTER COMPLAINTS
    // ==========================================

    const filteredComplaints = useMemo(() => {
        return complaints.filter((complaint) => {
            const query = search.toLowerCase();

            const matchesSearch =
                complaint.title?.toLowerCase().includes(query) ||
                complaint.location?.address?.toLowerCase().includes(query) ||
                complaint.location?.city?.toLowerCase().includes(query) ||
                complaint.category?.toLowerCase().includes(query);

            const matchesStatus =
                statusFilter === "ALL" ||
                complaint.status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [complaints, search, statusFilter]);


    // ==========================================
    // DASHBOARD STATISTICS
    // ==========================================

    const totalComplaints = complaints.length;

    const resolvedComplaints = complaints.filter(
        (complaint) =>
            ["RESOLVED", "VERIFIED"].includes(complaint.status)
    ).length;

    const activeComplaints = complaints.filter(
        (complaint) =>
            [
                "REPORTED",
                "UNDER_REVIEW",
                "ASSIGNED",
                "IN_PROGRESS",
                "REOPENED",
            ].includes(complaint.status)
    ).length;

    const resolutionRate = totalComplaints
        ? Math.round(
            (resolvedComplaints / totalComplaints) * 100
        )
        : 0;


    // ==========================================
    // HELPER: GET COMPLAINT IMAGE
    // ==========================================

    const getComplaintImage = (complaint) => {
        return complaint.images?.[0]?.url || null;
    };


    // ==========================================
    // HELPER: GET COMPLAINT LOCATION
    // ==========================================

    const getLocation = (complaint) => {
        const location = complaint.location;

        if (!location) return "Location unavailable";

        if (typeof location === "string") {
            return location;
        }

        return (
            location.address ||
            location.city ||
            "Location unavailable"
        );
    };


    // ==========================================
    // RENDER DASHBOARD
    // ==========================================

    return (
        <div className="citizen-dashboard">

            {/* Header */}
            <header className="dashboard-header">

                <Link to="/" className="dashboard-brand">
                    CIVIC<span>.</span>SOCIAL
                </Link>

                <div className="dashboard-header-right">

                    <span className="citizen-label">
                        CITIZEN PORTAL
                    </span>

                    <Link
                        to="/complaints/new"
                        className="header-report-btn"
                    >
                        <Plus size={17} />
                        Report an Issue
                    </Link>

                    <button
                        type="button"
                        className="header-report-btn"
                        onClick={handleLogout}
                        disabled={loggingOut}
                    >
                        <LogOut size={17} />

                        {loggingOut
                            ? "Logging out..."
                            : "Logout"}
                    </button>

                </div>

            </header>


            <main className="dashboard-main">

                {/* Welcome section */}
                <section className="dashboard-welcome">

                    <div>
                        <span className="dashboard-eyebrow">
                            YOUR CIVIC ACTIVITY
                        </span>

                        <h1>
                            Your voice.
                            <br />
                            Your <span>neighbourhood.</span>
                        </h1>

                        <p>
                            Track the issues you have reported and
                            see how your community is progressing.
                        </p>
                    </div>

                    <div className="welcome-decoration">
                        <span>CS</span>
                        <div className="decoration-line"></div>
                        <small>BUILDING BETTER COMMUNITIES</small>
                    </div>

                </section>


                {/* Statistics */}
                <section className="dashboard-stats">

                    <div className="stat-card">
                        <div className="stat-top">
                            <span>TOTAL REPORTS</span>
                            <FileText size={19} />
                        </div>

                        <h2>{totalComplaints}</h2>
                        <p>Issues reported by you</p>
                    </div>

                    <div className="stat-card">
                        <div className="stat-top">
                            <span>IN PROGRESS</span>
                            <Clock3 size={19} />
                        </div>

                        <h2>{activeComplaints}</h2>
                        <p>Awaiting resolution</p>
                    </div>

                    <div className="stat-card">
                        <div className="stat-top">
                            <span>RESOLVED</span>
                            <CheckCircle2 size={19} />
                        </div>

                        <h2>{resolvedComplaints}</h2>
                        <p>Resolved or verified</p>
                    </div>

                    <div className="stat-card stat-highlight">
                        <div className="stat-top">
                            <span>RESOLUTION RATE</span>
                            <ShieldCheck size={19} />
                        </div>

                        <h2>{resolutionRate}%</h2>
                        <p>Of your reported issues</p>
                    </div>

                </section>


                {/* Complaint section */}
                <section className="complaints-section">

                    <div className="complaints-heading">

                        <div>
                            <span className="dashboard-eyebrow">
                                YOUR SUBMISSIONS
                            </span>

                            <h2>Reported complaints</h2>

                            <p>
                                Every report is a step towards a better city.
                            </p>
                        </div>

                        <button
                            className="refresh-btn"
                            onClick={fetchComplaints}
                            disabled={loading}
                        >
                            <RefreshCw
                                size={16}
                                className={
                                    loading ? "spin-icon" : ""
                                }
                            />

                            Refresh
                        </button>

                    </div>


                    {/* Search and filter */}
                    <div className="complaint-toolbar">

                        <div className="complaint-search">

                            <Search size={18} />

                            <input
                                type="text"
                                placeholder="Search by title, location or category..."
                                value={search}
                                onChange={(e) =>
                                    setSearch(e.target.value)
                                }
                            />

                            {search && (
                                <button
                                    type="button"
                                    onClick={() => setSearch("")}
                                >
                                    <X size={16} />
                                </button>
                            )}

                        </div>

                        <select
                            value={statusFilter}
                            onChange={(e) =>
                                setStatusFilter(e.target.value)
                            }
                            className="status-filter"
                        >
                            {STATUS_OPTIONS.map((status) => (
                                <option
                                    key={status}
                                    value={status}
                                >
                                    {status === "ALL"
                                        ? "All statuses"
                                        : formatStatus(status)}
                                </option>
                            ))}
                        </select>

                    </div>


                    {/* Messages */}
                    {error && (
                        <div className="dashboard-message error-message">
                            <XCircle size={17} />
                            {error}
                        </div>
                    )}

                    {actionMessage && (
                        <div className="dashboard-message success-message">
                            <CheckCircle2 size={17} />
                            {actionMessage}
                        </div>
                    )}


                    {/* Loading and complaints */}
                    {loading ? (

                        <div className="dashboard-loading">
                            <RefreshCw
                                className="spin-icon"
                                size={25}
                            />
                            <p>Loading your complaints...</p>
                        </div>

                    ) : filteredComplaints.length === 0 ? (

                        <div className="complaint-empty">

                            <div className="empty-icon">
                                <FileText size={30} />
                            </div>

                            <h3>
                                {complaints.length === 0
                                    ? "No complaints yet"
                                    : "No matching complaints"}
                            </h3>

                            <p>
                                {complaints.length === 0
                                    ? "Start making a difference in your neighbourhood by reporting an issue."
                                    : "Try changing your search or status filter."}
                            </p>

                            {complaints.length === 0 && (
                                <Link
                                    to="/complaints/new"
                                    className="empty-report-btn"
                                >
                                    <Plus size={17} />
                                    Report your first issue
                                </Link>
                            )}

                        </div>

                    ) : (

                        <>
                            <div className="complaint-results">
                                Showing {filteredComplaints.length} of{" "}
                                {totalComplaints} complaints
                            </div>

                            <div className="complaint-card-grid">

                                {filteredComplaints.map((complaint) => {
                                    const image = getComplaintImage(complaint);

                                    return (
                                        <article
                                            className="complaint-card"
                                            key={complaint._id}
                                        >

                                            {/* Image */}
                                            <Link
                                                to={`/complaints/${complaint._id}`}
                                                className="complaint-card-image"
                                            >
                                                {image ? (
                                                    <img
                                                        src={image}
                                                        alt={complaint.title}
                                                    />
                                                ) : (
                                                    <div className="image-placeholder">
                                                        <FileText size={30} />
                                                        <span>NO IMAGE AVAILABLE</span>
                                                    </div>
                                                )}

                                                <span
                                                    className={`complaint-status status-${complaint.status?.toLowerCase()}`}
                                                >
                                                    {formatStatus(complaint.status)}
                                                </span>
                                            </Link>


                                            {/* Content */}
                                            <div className="complaint-card-body">

                                                <div className="complaint-card-meta">
                                                    <span>
                                                        {formatStatus(complaint.category)}
                                                    </span>

                                                    <span>
                                                        {formatDate(complaint.createdAt)}
                                                    </span>
                                                </div>

                                                <Link
                                                    to={`/complaints/${complaint._id}`}
                                                    className="complaint-card-title"
                                                >
                                                    {complaint.title}
                                                </Link>

                                                <p className="complaint-card-description">
                                                    {complaint.description}
                                                </p>

                                                <div className="complaint-card-location">
                                                    <MapPin size={15} />

                                                    <span>
                                                        {getLocation(complaint)}
                                                    </span>
                                                </div>

                                                <div className="complaint-card-footer">

                                                    <Link
                                                        to={`/complaints/${complaint._id}`}
                                                        className="view-details-btn"
                                                    >
                                                        View Details
                                                        <ArrowRight size={16} />
                                                    </Link>

                                                    {complaint.status === "RESOLVED" && (
                                                        <div className="complaint-actions">

                                                            <button
                                                                type="button"
                                                                disabled={
                                                                    updatingId === complaint._id
                                                                }
                                                                onClick={() =>
                                                                    handleStatusUpdate(
                                                                        complaint._id,
                                                                        "VERIFIED"
                                                                    )
                                                                }
                                                                title="Verify resolution"
                                                            >
                                                                <CheckCircle2 size={17} />
                                                            </button>

                                                            <button
                                                                type="button"
                                                                disabled={
                                                                    updatingId === complaint._id
                                                                }
                                                                onClick={() =>
                                                                    handleStatusUpdate(
                                                                        complaint._id,
                                                                        "REOPENED"
                                                                    )
                                                                }
                                                                title="Reopen complaint"
                                                            >
                                                                <RefreshCw size={17} />
                                                            </button>

                                                        </div>
                                                    )}

                                                </div>

                                            </div>

                                        </article>
                                    );
                                })}

                            </div>
                        </>

                    )}

                </section>

            </main>


            {/* Footer */}
            <footer className="dashboard-footer">
                <span>CIVIC.SOCIAL</span>
                <p>Small actions. Meaningful change.</p>
            </footer>

        </div>
    );
}

export default Dashboard;
