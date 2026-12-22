
import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    Link,
    useNavigate,
} from "react-router-dom";

import {
    Activity,
    ArrowUpRight,
    CheckCircle2,
    Clock3,
    FileText,
    LogOut,
    MapPin,
    RefreshCw,
    User,
    AlertCircle,
} from "lucide-react";

import api from "../services/api";
import "./WorkerDashboard.css";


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

const getLocation = (location) => {
    if (!location) return "Location unavailable";

    if (typeof location === "string") {
        return location;
    }

    if (typeof location === "object") {
        return (
            location.address ||
            location.city ||
            location.formattedAddress ||
            "Location unavailable"
        );
    }

    return "Location unavailable";
};


// ==========================================
// WORKER DASHBOARD
// ==========================================

function WorkerDashboard() {
    const navigate = useNavigate();

    // Dashboard state
    const [complaints, setComplaints] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [updatingId, setUpdatingId] = useState("");
    const [actionMessage, setActionMessage] = useState("");

    // Logout state
    const [loggingOut, setLoggingOut] = useState(false);


    // ==========================================
    // VERIFY WORKER SESSION
    // ==========================================

    const verifySession = useCallback(async () => {
        try {
            const response = await api.get("/auth/me");

            const user = response.data.user;

            if (!user || user.role !== "WORKER") {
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
    }, [navigate]);


    // ==========================================
    // FETCH ASSIGNED COMPLAINTS
    // ==========================================

    const fetchAssignedComplaints = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get(
                "/complaints/assigned-complaints"
            );

            setComplaints(response.data.complaints || []);

        } catch (err) {
            console.error("Worker dashboard error:", err);

            if (err.response?.status === 401) {
                navigate("/", { replace: true });
                return;
            }

            setError(
                err.response?.data?.message ||
                "Unable to load assigned complaints."
            );

        } finally {
            setLoading(false);
        }
    }, [navigate]);


    // ==========================================
    // INITIALIZE DASHBOARD
    // VERIFY SESSION BEFORE FETCHING DATA
    // ==========================================

    useEffect(() => {
        let isMounted = true;

        const initializeDashboard = async () => {
            const isAuthenticated = await verifySession();

            if (!isMounted) return;

            if (isAuthenticated) {
                await fetchAssignedComplaints();
            } else {
                setLoading(false);
            }
        };

        initializeDashboard();

        return () => {
            isMounted = false;
        };

    }, [verifySession, fetchAssignedComplaints]);


    // ==========================================
    // LOGOUT WORKER
    // ==========================================

    const handleLogout = async () => {
        try {
            setLoggingOut(true);
            setError("");

            await api.post("/auth/logout");

            navigate("/", { replace: true });

        } catch (err) {
            console.error("Worker logout failed:", err);

            setError(
                err.response?.data?.message ||
                "Unable to logout. Please try again."
            );

        } finally {
            setLoggingOut(false);
        }
    };


    // ==========================================
    // UPDATE COMPLAINT STATUS
    // ==========================================

    const handleStatusUpdate = async (complaintId, status) => {
        try {
            setUpdatingId(complaintId);
            setActionMessage("");
            setError("");

            await api.patch(
                `/complaints/${complaintId}/status`,
                { status }
            );

            setComplaints((previous) =>
                previous.map((complaint) =>
                    complaint._id === complaintId
                        ? { ...complaint, status }
                        : complaint
                )
            );

            setActionMessage(
                `Complaint status updated to ${formatStatus(status)}.`
            );

        } catch (err) {
            console.error("Status update error:", err);

            if (err.response?.status === 401) {
                navigate("/", { replace: true });
                return;
            }

            setError(
                err.response?.data?.message ||
                "Unable to update complaint status."
            );

        } finally {
            setUpdatingId("");
        }
    };


    // ==========================================
    // DASHBOARD STATISTICS
    // ==========================================

    const stats = useMemo(() => {
        const assigned = complaints.filter(
            (complaint) => complaint.status === "ASSIGNED"
        ).length;

        const inProgress = complaints.filter(
            (complaint) => complaint.status === "IN_PROGRESS"
        ).length;

        const resolved = complaints.filter(
            (complaint) => complaint.status === "RESOLVED"
        ).length;

        return {
            total: complaints.length,
            assigned,
            inProgress,
            resolved,
        };

    }, [complaints]);


    // ==========================================
    // RENDER
    // ==========================================

    return (
        <main className="worker-dashboard">

            {/* HEADER */}
            <header className="worker-header">

                <Link to="/" className="worker-brand">
                    CIVIC<span>.SOCIAL</span>
                </Link>

                <div className="worker-header-right">

                    <span className="worker-role">
                        WORKER PORTAL
                    </span>

                    <button
                        type="button"
                        className="worker-refresh"
                        onClick={fetchAssignedComplaints}
                        disabled={loading || loggingOut}
                    >
                        <RefreshCw
                            size={14}
                            className={loading ? "worker-spin" : ""}
                        />

                        {loading ? "Loading..." : "Refresh"}
                    </button>

                    <button
                        type="button"
                        className="worker-refresh"
                        onClick={handleLogout}
                        disabled={loggingOut}
                    >
                        <LogOut size={14} />

                        {loggingOut ? "Logging out..." : "Logout"}
                    </button>

                </div>

            </header>


            <section className="worker-content">

                {/* PAGE HEADING */}
                <section className="worker-heading">

                    <p className="worker-eyebrow">
                        FIELD OPERATIONS
                    </p>

                    <h1>
                        My Assigned Complaints
                    </h1>

                    <p>
                        Manage your assigned civic issues, update
                        work progress and track completed tasks.
                    </p>

                </section>


                {/* STATISTICS */}
                <section className="worker-stats">

                    <article className="worker-stat">

                        <p>
                            <FileText size={16} />
                            Total assigned
                        </p>

                        <h2>{stats.total}</h2>

                    </article>


                    <article className="worker-stat">

                        <p>
                            <Clock3 size={16} />
                            Assigned
                        </p>

                        <h2>{stats.assigned}</h2>

                    </article>


                    <article className="worker-stat">

                        <p>
                            <Activity size={16} />
                            In progress
                        </p>

                        <h2>{stats.inProgress}</h2>

                    </article>


                    <article className="worker-stat worker-stat-highlight">

                        <p>
                            <CheckCircle2 size={16} />
                            Resolved
                        </p>

                        <h2>{stats.resolved}</h2>

                    </article>

                </section>


                {/* SUCCESS MESSAGE */}
                {actionMessage && (

                    <div className="worker-message" role="status">

                        <CheckCircle2 size={18} />

                        {actionMessage}

                    </div>

                )}


                {/* ERROR MESSAGE */}
                {error && (

                    <div className="worker-error" role="alert">

                        <AlertCircle size={18} />

                        {error}

                    </div>

                )}


                {/* COMPLAINTS SECTION */}
                <section className="worker-complaints-section">

                    <div className="worker-section-heading">

                        <div>

                            <p className="worker-eyebrow">
                                YOUR ASSIGNED TASKS
                            </p>

                            <h2>
                                Work overview
                            </h2>

                        </div>

                        <span>
                            {complaints.length} complaints
                        </span>

                    </div>


                    {/* LOADING */}
                    {loading ? (

                        <div className="worker-empty-state">

                            <RefreshCw
                                size={24}
                                className="worker-spin"
                            />

                            <p>Loading your assigned complaints...</p>

                        </div>

                    ) : complaints.length === 0 ? (

                        /* EMPTY STATE */
                        <div className="worker-empty-state">

                            <FileText size={38} />

                            <h3>No assigned complaints yet</h3>

                            <p>
                                New tasks assigned by the administration
                                will appear here.
                            </p>

                        </div>

                    ) : (

                        /* COMPLAINT CARDS */
                        <div className="worker-complaint-grid">

                            {complaints.map((complaint) => {

                                const status =
                                    complaint.status?.toUpperCase() || "";

                                const priority =
                                    complaint.priority?.toUpperCase() || "MEDIUM";

                                const complaintImage =
                                    complaint.images?.[0]?.url;

                                return (

                                    <article
                                        className="worker-complaint-card"
                                        key={complaint._id}
                                    >

                                        {/* IMAGE */}
                                        <div className="worker-card-image">

                                            {complaintImage ? (

                                                <img
                                                    src={complaintImage}
                                                    alt={complaint.title}
                                                    loading="lazy"
                                                />

                                            ) : (

                                                <div className="worker-image-placeholder">

                                                    <FileText size={30} />

                                                    <span>
                                                        NO IMAGE AVAILABLE
                                                    </span>

                                                </div>

                                            )}

                                            <span
                                                className={`worker-status status-${status.toLowerCase()}`}
                                            >
                                                {formatStatus(status)}
                                            </span>

                                        </div>


                                        {/* CARD CONTENT */}
                                        <div className="worker-card-content">

                                            <div className="worker-card-topline">

                                                <span className="worker-category">
                                                    {formatStatus(complaint.category)}
                                                </span>

                                                <span
                                                    className={`worker-priority priority-${priority.toLowerCase()}`}
                                                >
                                                    {priority} PRIORITY
                                                </span>

                                            </div>


                                            <h3>
                                                {complaint.title}
                                            </h3>


                                            <p className="worker-description">
                                                {complaint.description ||
                                                    "No description provided."}
                                            </p>


                                            {/* DETAILS */}
                                            <div className="worker-card-details">

                                                <div>

                                                    <span>
                                                        <MapPin size={12} />
                                                        LOCATION
                                                    </span>

                                                    <p>
                                                        {getLocation(complaint.location)}
                                                    </p>

                                                </div>


                                                <div>

                                                    <span>
                                                        <User size={12} />
                                                        REPORTED BY
                                                    </span>

                                                    <p>
                                                        {complaint.reportedBy?.name ||
                                                            "Unknown"}
                                                    </p>

                                                </div>


                                                <div>

                                                    <span>
                                                        REPORTED ON
                                                    </span>

                                                    <p>
                                                        {formatDate(complaint.createdAt)}
                                                    </p>

                                                </div>

                                            </div>


                                            {/* ACTIONS */}
                                            <div className="worker-card-actions">

                                                {status === "ASSIGNED" && (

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


                                                {status === "IN_PROGRESS" && (

                                                    <button
                                                        type="button"
                                                        className="worker-action-button worker-resolve-button"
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


                                                {status === "RESOLVED" && (

                                                    <span className="worker-completed-label">

                                                        <CheckCircle2 size={15} />

                                                        Work completed

                                                    </span>

                                                )}


                                                <Link
                                                    to={`/complaints/${complaint._id}`}
                                                    className="worker-view-link"
                                                >
                                                    View details
                                                    <ArrowUpRight size={16} />
                                                </Link>

                                            </div>

                                        </div>

                                    </article>

                                );
                            })}

                        </div>

                    )}

                </section>

            </section>

        </main>
    );
}

export default WorkerDashboard;
