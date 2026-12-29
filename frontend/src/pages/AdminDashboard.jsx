
import "./AdminDashboard.css";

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
    RefreshCw,
    LogOut,
    Search,
    MapPin,
    FileText,
    ArrowUpRight,
    Users,
    Clock3,
    CheckCircle2,
    AlertCircle,
    X,
} from "lucide-react";

import api from "../services/api";
import AdminMapPanel from "../components/AdminMapPanel";


// ==========================================
// CONFIGURATION
// ==========================================

const PAGE_SIZE = 10;

const PRIORITY_ORDER = {
    CRITICAL: 4,
    HIGH: 3,
    MEDIUM: 2,
    LOW: 1,
};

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

const CATEGORY_OPTIONS = [
    "ROAD",
    "ELECTRICITY",
    "GARBAGE",
    "STREETLIGHT",
    "WATER",
    "DRAINAGE",
    "TRAFFIC",
    "PUBLIC_PROPERTY",
    "ENVIRONMENT",
    "SANITATION",
    "OTHER",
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
// ADMIN DASHBOARD COMPONENT
// ==========================================

function AdminDashboard() {

    const navigate = useNavigate();


    // ==========================================
    // 1. DASHBOARD STATE
    // ==========================================

    const [complaints, setComplaints] = useState([]);
    const [workers, setWorkers] = useState([]);

    const [stats, setStats] = useState({
        total: 0,
        reported: 0,
        inProgress: 0,
        resolved: 0,
        verified: 0,
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [loggingOut, setLoggingOut] = useState(false);
    const [adminVerified, setAdminVerified] = useState(false);

    const [pagination, setPagination] = useState({
        currentPage: 1,
        pageSize: PAGE_SIZE,
        totalComplaints: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false,
    });

    // Worker assignment state
    const [selectedWorkers, setSelectedWorkers] = useState({});
    const [assigningId, setAssigningId] = useState("");
    const [assignError, setAssignError] = useState("");
    const [assignSuccess, setAssignSuccess] = useState("");

    // Search and filters
    const [searchTerm, setSearchTerm] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [categoryFilter, setCategoryFilter] = useState("ALL");

    // Sorting and pagination
    const [sortBy, setSortBy] = useState("NEWEST");
    const [currentPage, setCurrentPage] = useState(1);


    // ==========================================
    // 2. DEBOUNCE SEARCH
    // ==========================================

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm.trim());
            setCurrentPage(1);
        }, 350);

        return () => clearTimeout(timer);

    }, [searchTerm]);


    // ==========================================
    // 3. FETCH WORKERS
    // ==========================================

    const fetchWorkers = useCallback(async () => {
        try {
            const response = await api.get("/users/workers");

            setWorkers(response.data.workers || []);

        } catch (err) {
            console.error("Workers fetch error:", err);

            if (err.response?.status === 401) {
                navigate("/", { replace: true });
            }
        }
    }, [navigate]);


    // ==========================================
    // 4. FETCH GLOBAL DASHBOARD STATISTICS
    // ==========================================

    const fetchDashboardStats = useCallback(async () => {
        try {
            const response = await api.get("/complaints/stats");

            setStats({
                total: response.data.stats.total || 0,
                reported: response.data.stats.reported || 0,
                inProgress: response.data.stats.inProgress || 0,
                resolved: response.data.stats.resolved || 0,
                verified: response.data.stats.verified || 0,
            });

        } catch (err) {
            console.error("Dashboard statistics error:", err);

            if (err.response?.status === 401) {
                navigate("/", { replace: true });
            }
        }
    }, [navigate]);


    // ==========================================
    // 5. FETCH PAGINATED COMPLAINTS
    // ==========================================

    const fetchComplaints = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const params = {
                page: currentPage,
                limit: PAGE_SIZE,
                search: debouncedSearch,
                sort:
                    sortBy === "OLDEST"
                        ? "oldest"
                        : "newest",
            };

            if (statusFilter !== "ALL") {
                params.status = statusFilter;
            }

            if (categoryFilter !== "ALL") {
                params.category = categoryFilter;
            }

            const response = await api.get("/complaints/all", {
                params,
            });

            setComplaints(response.data.complaints || []);

            if (response.data.pagination) {
                setPagination(response.data.pagination);
            }

        } catch (err) {
            console.error("Complaints fetch error:", err);

            if (err.response?.status === 401) {
                navigate("/", { replace: true });
                return;
            }

            setError(
                err.response?.data?.message ||
                "Unable to load complaints. Please try again."
            );

        } finally {
            setLoading(false);
        }

    }, [
        currentPage,
        debouncedSearch,
        statusFilter,
        categoryFilter,
        sortBy,
        navigate,
    ]);


    // ==========================================
    // 6. VERIFY ADMIN SESSION
    // ==========================================

    const verifySession = useCallback(async () => {
        try {
            const response = await api.get("/auth/me");

            const user = response.data.user;

            if (!user || user.role !== "ADMIN") {
                navigate("/", { replace: true });
                return false;
            }

            return true;

        } catch (err) {
            console.error("Admin session verification failed:", err);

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
    // 7. INITIALIZE ADMIN DASHBOARD
    // ==========================================

    useEffect(() => {
        let isMounted = true;

        const initializeDashboard = async () => {
            const isAuthenticated = await verifySession();

            if (!isMounted) return;

            if (isAuthenticated) {
                setAdminVerified(true);
            } else {
                setLoading(false);
            }
        };

        initializeDashboard();

        return () => {
            isMounted = false;
        };

    }, [verifySession]);


    // ==========================================
    // 8. LOAD DATA AFTER ADMIN VERIFICATION
    // ==========================================

    useEffect(() => {
        if (!adminVerified) return;

        fetchWorkers();
        fetchDashboardStats();

    }, [
        adminVerified,
        fetchWorkers,
        fetchDashboardStats,
    ]);


    useEffect(() => {
        if (!adminVerified) return;

        fetchComplaints();

    }, [
        adminVerified,
        fetchComplaints,
    ]);


    // ==========================================
    // 9. ADMIN LOGOUT
    // ==========================================

    const handleLogout = async () => {
        try {
            setLoggingOut(true);
            setError("");

            await api.post("/auth/logout");

            navigate("/", { replace: true });

        } catch (err) {
            console.error("Admin logout failed:", err);

            setError(
                err.response?.data?.message ||
                "Unable to logout. Please try again."
            );

        } finally {
            setLoggingOut(false);
        }
    };


    // ==========================================
    // 10. REFRESH DASHBOARD
    // ==========================================

    const fetchDashboardData = () => {
        if (!adminVerified) return;

        fetchWorkers();
        fetchComplaints();
        fetchDashboardStats();
    };


    // ==========================================
    // 11. WORKER SELECTION
    // ==========================================

    const handleWorkerChange = (complaintId, workerId) => {
        setSelectedWorkers((previous) => ({
            ...previous,
            [complaintId]: workerId,
        }));

        setAssignError("");
        setAssignSuccess("");
    };


    // ==========================================
    // 12. ASSIGN WORKER
    // ==========================================

    const handleAssignWorker = async (complaintId) => {

        const workerId = selectedWorkers[complaintId];

        if (!workerId) {
            setAssignError("Please select a worker first.");
            setAssignSuccess("");
            return;
        }

        try {
            setAssigningId(complaintId);
            setAssignError("");
            setAssignSuccess("");

            await api.patch(
                `/complaints/${complaintId}/assign`,
                { workerId }
            );

            setSelectedWorkers((previous) => ({
                ...previous,
                [complaintId]: "",
            }));

            setAssignSuccess("Worker assigned successfully.");

            // Refresh the current server-side page.
            await Promise.all([
                fetchComplaints(),
                fetchDashboardStats(),
            ]);

        } catch (err) {
            console.error("Worker assignment error:", err);

            if (err.response?.status === 401) {
                navigate("/", { replace: true });
                return;
            }

            setAssignError(
                err.response?.data?.message ||
                "Unable to assign the worker."
            );

        } finally {
            setAssigningId("");
        }
    };


    // ==========================================
    // 13. RESET PAGE WHEN FILTERS CHANGE
    // ==========================================



    // ==========================================
    // 14. PRIORITY SORTING
    // ==========================================

    // Priority sorting is currently performed on the
    // records returned for the current page only.
    // Global priority sorting requires backend support.

    const displayedComplaints = useMemo(() => {
        const sorted = [...complaints];

        if (sortBy === "HIGHEST_PRIORITY") {
            sorted.sort(
                (a, b) =>
                    (PRIORITY_ORDER[b.priority?.toUpperCase()] || 0) -
                    (PRIORITY_ORDER[a.priority?.toUpperCase()] || 0)
            );
        }

        if (sortBy === "LOWEST_PRIORITY") {
            sorted.sort(
                (a, b) =>
                    (PRIORITY_ORDER[a.priority?.toUpperCase()] || 0) -
                    (PRIORITY_ORDER[b.priority?.toUpperCase()] || 0)
            );
        }

        return sorted;

    }, [complaints, sortBy]);


    // ==========================================
    // 15. PAGINATION
    // ==========================================

    const totalPages = pagination.totalPages || 0;

    const safeCurrentPage =
        pagination.currentPage || currentPage;

    const goToPreviousPage = () => {
        if (pagination.hasPreviousPage) {
            setCurrentPage((previous) => previous - 1);
        }
    };

    const goToNextPage = () => {
        if (pagination.hasNextPage) {
            setCurrentPage((previous) => previous + 1);
        }
    };

    const firstRecord =
        pagination.totalComplaints === 0
            ? 0
            : (safeCurrentPage - 1) * PAGE_SIZE + 1;

    const lastRecord = Math.min(
        safeCurrentPage * PAGE_SIZE,
        pagination.totalComplaints
    );


    // ==========================================
    // 16. CLEAR FILTERS
    // ==========================================

    const clearFilters = () => {
        setSearchTerm("");
        setDebouncedSearch("");
        setStatusFilter("ALL");
        setCategoryFilter("ALL");
        setSortBy("NEWEST");
        setCurrentPage(1);
    };

    const hasActiveFilters =
        searchTerm !== "" ||
        statusFilter !== "ALL" ||
        categoryFilter !== "ALL" ||
        sortBy !== "NEWEST";


    // ==========================================
    // 17. RENDER DASHBOARD
    // ==========================================

    return (
        <main className="admin-dashboard">

            {/* HEADER */}
            <header className="admin-header">

                <Link to="/" className="admin-brand">
                    CIVIC<span>.SOCIAL</span>
                </Link>

                <div>

                    <span className="admin-role">
                        ADMINISTRATOR
                    </span>

                    <button
                        type="button"
                        className="admin-refresh"
                        onClick={fetchDashboardData}
                        disabled={loading || loggingOut}
                    >
                        <RefreshCw
                            size={14}
                            className={loading ? "admin-spin" : ""}
                        />

                        {loading ? "Loading..." : "Refresh"}
                    </button>

                    <button
                        type="button"
                        className="admin-refresh"
                        onClick={handleLogout}
                        disabled={loggingOut}
                    >
                        <LogOut size={14} />

                        {loggingOut
                            ? "Logging out..."
                            : "Logout"}
                    </button>

                </div>

            </header>


            <section className="admin-content">

                {/* HEADING */}
                <section className="admin-heading">

                    <p className="admin-eyebrow">
                        ADMINISTRATION
                    </p>

                    <h1>Complaint Management</h1>

                    <p>
                        Review reported issues, assign workers,
                        and monitor resolution progress.
                    </p>

                </section>


                {/* STATISTICS */}
                <section className="admin-stats">

                    <article className="admin-stat">

                        <p>
                            <FileText size={15} />
                            Total complaints
                        </p>

                        <h2>{stats.total}</h2>

                    </article>


                    <article className="admin-stat">

                        <p>
                            <AlertCircle size={15} />
                            New reports
                        </p>

                        <h2>{stats.reported}</h2>

                    </article>


                    <article className="admin-stat">

                        <p>
                            <Clock3 size={15} />
                            In progress
                        </p>

                        <h2>{stats.inProgress}</h2>

                    </article>


                    <article className="admin-stat">

                        <p>
                            <CheckCircle2 size={15} />
                            Resolved
                        </p>

                        <h2>{stats.resolved}</h2>

                    </article>

                </section>


                {/* ASSIGNMENT FEEDBACK */}
                {assignError && (

                    <div className="admin-error" role="alert">

                        <X size={17} />

                        {assignError}

                    </div>

                )}


                {assignSuccess && (

                    <div className="admin-message" role="status">

                        <CheckCircle2 size={17} />

                        {assignSuccess}

                    </div>

                )}


                {/* COMPLAINT MANAGEMENT */}
                <section className="admin-table-section">

                    <div className="admin-table-heading">

                        <div>

                            <p className="admin-eyebrow">
                                CIVIC ISSUE MONITORING
                            </p>

                            <h2>All complaints</h2>

                        </div>

                        <span>
                            {pagination.totalComplaints} matching
                        </span>

                    </div>


                    {/* SEARCH AND FILTERS */}
                    <div className="admin-filters">

                        <div className="admin-search-box">

                            <Search size={17} />

                            <input
                                type="search"
                                placeholder="Search complaints..."
                                value={searchTerm}
                                onChange={(event) => {
                                    setSearchTerm(event.target.value);
                                }}
                                aria-label="Search complaints"
                            />

                            {searchTerm && (

                                <button
                                    type="button"
                                    onClick={() => setSearchTerm("")}
                                    aria-label="Clear search"
                                >
                                    <X size={15} />
                                </button>

                            )}

                        </div>


                        <select
                            value={statusFilter}
                            onChange={(event) => {
                                setStatusFilter(event.target.value);
                                setCurrentPage(1);
                            }}
                            aria-label="Filter by status"
                        >

                            {STATUS_OPTIONS.map((status) => (

                                <option key={status} value={status}>
                                    {status === "ALL"
                                        ? "All statuses"
                                        : formatStatus(status)}
                                </option>

                            ))}

                        </select>


                        <select
                            value={categoryFilter}
                            onChange={(event) => {
                                setCategoryFilter(event.target.value);
                                setCurrentPage(1);
                            }}
                            aria-label="Filter by category"
                        >

                            <option value="ALL">
                                All categories
                            </option>

                            {CATEGORY_OPTIONS.map((category) => (

                                <option key={category} value={category}>
                                    {formatStatus(category)}
                                </option>

                            ))}

                        </select>


                        <select
                            value={sortBy}
                            onChange={(event) => {
                                setSortBy(event.target.value);
                                setCurrentPage(1);
                            }}
                            aria-label="Sort complaints"
                        >

                            <option value="NEWEST">
                                Newest first
                            </option>

                            <option value="OLDEST">
                                Oldest first
                            </option>

                            <option value="HIGHEST_PRIORITY">
                                Highest priority
                            </option>

                            <option value="LOWEST_PRIORITY">
                                Lowest priority
                            </option>

                        </select>


                        <button
                            type="button"
                            className="admin-refresh"
                            onClick={clearFilters}
                            disabled={!hasActiveFilters}
                        >
                            Clear filters
                        </button>

                    </div>


                    {/* LOADING */}
                    <AdminMapPanel
                        search={debouncedSearch}
                        status={statusFilter}
                        category={categoryFilter}
                        version={stats}
                        workers={workers}
                        onAssigned={() => { fetchComplaints(); fetchDashboardStats(); }}
                    />

                    {loading ? (

                        <div className="admin-message">

                            <RefreshCw
                                size={20}
                                className="admin-spin"
                            />

                            Loading dashboard data...

                        </div>

                    ) : error ? (

                        <div className="admin-error" role="alert">

                            <AlertCircle size={19} />

                            {error}

                        </div>

                    ) : complaints.length === 0 ? (

                        <div className="admin-empty">

                            <FileText size={35} />

                            <h3>
                                {pagination.totalComplaints === 0
                                    ? "No matching complaints"
                                    : "No complaints on this page"}
                            </h3>

                            <p>
                                {hasActiveFilters
                                    ? "Try changing your search or filters."
                                    : "New citizen reports will appear here."}
                            </p>

                        </div>

                    ) : (

                        <>

                            {/* COMPLAINT CARDS */}
                            <div className="admin-complaint-grid">

                                {displayedComplaints.map((complaint) => {

                                    const normalizedStatus =
                                        complaint.status?.toUpperCase() || "";

                                    const normalizedPriority =
                                        complaint.priority?.toUpperCase() || "MEDIUM";

                                    const canAssign =
                                        !complaint.assignedTo &&
                                        [
                                            "UNDER_REVIEW",
                                            "REOPENED",
                                        ].includes(normalizedStatus);

                                    const assignedWorker =
                                        complaint.assignedTo;

                                    // Supports URL strings and older object-shaped images.
                                    const firstImage = complaint.images?.[0];

                                    const complaintImage =
                                        typeof firstImage === "string"
                                            ? firstImage
                                            : firstImage?.url;

                                    return (

                                        <article
                                            className="admin-complaint-card"
                                            key={complaint._id}
                                        >

                                            {/* IMAGE */}
                                            <div className="admin-card-image">

                                                {complaintImage ? (

                                                    <img
                                                        src={complaintImage}
                                                        alt={complaint.title}
                                                        loading="lazy"
                                                    />

                                                ) : (

                                                    <div className="admin-image-placeholder">

                                                        <FileText size={30} />

                                                        <span>
                                                            NO IMAGE AVAILABLE
                                                        </span>

                                                    </div>

                                                )}

                                                <span
                                                    className={`admin-status status-${normalizedStatus.toLowerCase()}`}
                                                >
                                                    {formatStatus(normalizedStatus)}
                                                </span>

                                            </div>


                                            {/* CARD CONTENT */}
                                            <div className="admin-card-content">

                                                <div className="admin-card-topline">

                                                    <span className="admin-card-category">
                                                        {formatStatus(complaint.category)}
                                                    </span>

                                                    <span
                                                        className={`admin-priority priority-${normalizedPriority.toLowerCase()}`}
                                                    >
                                                        {normalizedPriority} PRIORITY
                                                    </span>

                                                </div>


                                                <h3>{complaint.title}</h3>


                                                <p className="admin-card-description">
                                                    {complaint.description ||
                                                        "No description provided."}
                                                </p>


                                                {/* INFORMATION */}
                                                <div className="admin-card-information">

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
                                                            <Users size={12} />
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


                                                {/* WORKER ASSIGNMENT */}
                                                <div className="admin-card-assignment">

                                                    <span className="assignment-label">
                                                        WORKER ASSIGNMENT
                                                    </span>


                                                    {assignedWorker ? (

                                                        <div className="assigned-worker">

                                                            <span className="worker-avatar">
                                                                {assignedWorker.name
                                                                    ?.charAt(0)
                                                                    ?.toUpperCase() || "W"}
                                                            </span>

                                                            <span>
                                                                {assignedWorker.name ||
                                                                    "Worker assigned"}
                                                            </span>

                                                        </div>

                                                    ) : canAssign ? (

                                                        <div className="admin-assignment">

                                                            <select
                                                                value={
                                                                    selectedWorkers[complaint._id] || ""
                                                                }
                                                                onChange={(event) =>
                                                                    handleWorkerChange(
                                                                        complaint._id,
                                                                        event.target.value
                                                                    )
                                                                }
                                                                disabled={
                                                                    assigningId === complaint._id
                                                                }
                                                                aria-label={`Select worker for ${complaint.title}`}
                                                            >

                                                                <option value="">
                                                                    Select worker
                                                                </option>

                                                                {workers.map((worker) => (

                                                                    <option
                                                                        key={worker._id}
                                                                        value={worker._id}
                                                                    >
                                                                        {worker.name}
                                                                    </option>

                                                                ))}

                                                            </select>


                                                            <button
                                                                type="button"
                                                                className="admin-assign-btn"
                                                                onClick={() =>
                                                                    handleAssignWorker(complaint._id)
                                                                }
                                                                disabled={
                                                                    assigningId === complaint._id ||
                                                                    workers.length === 0
                                                                }
                                                            >
                                                                {assigningId === complaint._id
                                                                    ? "Assigning..."
                                                                    : "Assign"}
                                                            </button>

                                                        </div>

                                                    ) : (

                                                        <span className="not-assigned">
                                                            Not assigned
                                                        </span>

                                                    )}

                                                </div>


                                                {/* FOOTER */}
                                                <div className="admin-card-footer">

                                                    <Link
                                                        to={`/complaints/${complaint._id}`}
                                                        state={{ from: "/admin" }}
                                                        className="admin-view-link"
                                                    >
                                                        Review complaint
                                                        <ArrowUpRight size={17} />
                                                    </Link>

                                                </div>

                                            </div>

                                        </article>

                                    );
                                })}

                            </div>


                            {/* SERVER-SIDE PAGINATION */}
                            <div className="admin-pagination">

                                <p>
                                    Showing{" "}
                                    {firstRecord}
                                    {" – "}
                                    {lastRecord}
                                    {" of "}
                                    {pagination.totalComplaints} complaints
                                </p>


                                <div className="pagination-buttons">

                                    <button
                                        type="button"
                                        onClick={goToPreviousPage}
                                        disabled={!pagination.hasPreviousPage}
                                    >
                                        Previous
                                    </button>

                                    <span>
                                        Page {safeCurrentPage} of {totalPages}
                                    </span>

                                    <button
                                        type="button"
                                        onClick={goToNextPage}
                                        disabled={!pagination.hasNextPage}
                                    >
                                        Next
                                    </button>

                                </div>

                            </div>

                        </>

                    )}

                </section>

            </section>

        </main>
    );
}

export default AdminDashboard;
