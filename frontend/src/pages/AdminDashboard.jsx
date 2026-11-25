
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import "./AdminDashboard.css";

// ==========================================
// CONFIGURATION
// ==========================================

// Maximum complaints displayed on one page.
const PAGE_SIZE = 10;

// Numeric ranking for priority-based sorting.
const PRIORITY_ORDER = {
  CRITICAL: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

function AdminDashboard() {
  // ==========================================
  // 1. DASHBOARD STATE
  // ==========================================

  const [complaints, setComplaints] = useState([]);
  const [workers, setWorkers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Worker assignment state.
  const [selectedWorkers, setSelectedWorkers] = useState({});
  const [assigningId, setAssigningId] = useState("");
  const [assignError, setAssignError] = useState("");
  const [assignSuccess, setAssignSuccess] = useState("");

  // Search and filter state.
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  // Sorting and pagination state.
  const [sortBy, setSortBy] = useState("NEWEST");
  const [currentPage, setCurrentPage] = useState(1);

  // ==========================================
  // 2. FETCH DASHBOARD DATA
  // Fetch complaints and workers simultaneously.
  // ==========================================

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [complaintsResponse, workersResponse] = await Promise.all([
        api.get("/complaints/all"),
        api.get("/users/workers"),
      ]);

      setComplaints(complaintsResponse.data.complaints || []);
      setWorkers(workersResponse.data.workers || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load dashboard data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // ==========================================
  // 3. WORKER SELECTION
  // Keep the selected worker ID for each complaint.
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
  // 4. ASSIGN WORKER
  // Update local complaint state after a successful
  // API request instead of fetching everything again.
  // ==========================================

  const handleAssignWorker = async (complaintId) => {
    const workerId = selectedWorkers[complaintId];

    if (!workerId) {
      setAssignError("Please select a worker first.");
      setAssignSuccess("");
      return;
    }

    setAssigningId(complaintId);
    setAssignError("");
    setAssignSuccess("");

    try {
      await api.patch(`/complaints/${complaintId}/assign`, {
        workerId,
      });

      // Find the worker to display their name immediately.
      const assignedWorker = workers.find(
        (worker) => worker._id === workerId
      );

      // Update only the complaint that was assigned.
      setComplaints((previous) =>
        previous.map((complaint) =>
          complaint._id === complaintId
            ? {
                ...complaint,
                status: "ASSIGNED",
                assignedTo: assignedWorker || {
                  _id: workerId,
                  name: "Assigned worker",
                },
              }
            : complaint
        )
      );

      // Clear the worker selection after assignment.
      setSelectedWorkers((previous) => ({
        ...previous,
        [complaintId]: "",
      }));

      setAssignSuccess("Worker assigned successfully.");
    } catch (err) {
      setAssignError(
        err.response?.data?.message ||
          "Unable to assign the worker."
      );
    } finally {
      setAssigningId("");
    }
  };

  // ==========================================
  // 5. DYNAMIC CATEGORY OPTIONS
  // Build category options from the available data.
  // ==========================================

  const categories = useMemo(() => {
    return [
      ...new Set(
        complaints
          .map((complaint) => complaint.category)
          .filter(Boolean)
      ),
    ].sort();
  }, [complaints]);

  // ==========================================
  // 6. SEARCH AND FILTER COMPLAINTS
  // Apply search, status and category filters together.
  // ==========================================

  const filteredComplaints = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return complaints.filter((complaint) => {
      const matchesSearch =
        !normalizedSearch ||
        complaint.title?.toLowerCase().includes(normalizedSearch) ||
        complaint.location?.toLowerCase().includes(normalizedSearch);

      const matchesStatus =
        statusFilter === "ALL" ||
        complaint.status?.toUpperCase() === statusFilter;

      const matchesCategory =
        categoryFilter === "ALL" ||
        complaint.category === categoryFilter;

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [complaints, searchTerm, statusFilter, categoryFilter]);

  // ==========================================
  // 7. SORT COMPLAINTS
  // Sort a copy of the filtered list.
  // This avoids modifying the original state array.
  // ==========================================

  const sortedComplaints = useMemo(() => {
    const sorted = [...filteredComplaints];

    switch (sortBy) {
      case "OLDEST":
        return sorted.sort(
          (a, b) =>
            new Date(a.createdAt).getTime() -
            new Date(b.createdAt).getTime()
        );

      case "HIGHEST_PRIORITY":
        return sorted.sort(
          (a, b) =>
            (PRIORITY_ORDER[b.priority] || 0) -
            (PRIORITY_ORDER[a.priority] || 0)
        );

      case "LOWEST_PRIORITY":
        return sorted.sort(
          (a, b) =>
            (PRIORITY_ORDER[a.priority] || 0) -
            (PRIORITY_ORDER[b.priority] || 0)
        );

      case "NEWEST":
      default:
        return sorted.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() -
            new Date(a.createdAt).getTime()
        );
    }
  }, [filteredComplaints, sortBy]);

  // ==========================================
  // 8. PAGINATION CALCULATIONS
  // Calculate total pages and visible complaints.
  // ==========================================

  const totalPages = Math.ceil(
    sortedComplaints.length / PAGE_SIZE
  );

  // Keep the current page within valid boundaries.
  const safeCurrentPage = Math.min(
    Math.max(currentPage, 1),
    Math.max(totalPages, 1)
  );

  // Calculate which complaints belong to this page.
  const paginatedComplaints = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * PAGE_SIZE;

    return sortedComplaints.slice(
      startIndex,
      startIndex + PAGE_SIZE
    );
  }, [sortedComplaints, safeCurrentPage]);

  // Reset pagination whenever search, filters or sorting change.
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, categoryFilter, sortBy]);

  // ==========================================
  // 9. PAGINATION NAVIGATION
  // ==========================================

  const goToPreviousPage = () => {
    setCurrentPage((previous) => Math.max(previous - 1, 1));
  };

  const goToNextPage = () => {
    setCurrentPage((previous) =>
      Math.min(previous + 1, totalPages)
    );
  };

  // ==========================================
  // 10. DASHBOARD STATISTICS
  // Calculate counts from all complaints,
  // regardless of the active filters.
  // ==========================================

  const stats = useMemo(
    () => ({
      total: complaints.length,

      reported: complaints.filter(
        (complaint) =>
          complaint.status?.toUpperCase() === "REPORTED"
      ).length,

      inProgress: complaints.filter((complaint) =>
        ["ASSIGNED", "IN_PROGRESS"].includes(
          complaint.status?.toUpperCase()
        )
      ).length,

      resolved: complaints.filter((complaint) =>
        ["RESOLVED", "VERIFIED"].includes(
          complaint.status?.toUpperCase()
        )
      ).length,
    }),
    [complaints]
  );

  // ==========================================
  // 11. CLEAR SEARCH, FILTERS AND SORTING
  // Restore the default complaint list.
  // ==========================================

  const clearFilters = () => {
    setSearchTerm("");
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
  // 12. DASHBOARD UI
  // ==========================================

  return (
    <main className="admin-dashboard">
      {/* Dashboard header and refresh button */}
      <header className="admin-header">
        <Link to="/" className="admin-brand">
          Civic<span>Social</span>
        </Link>

        <div>
          <span className="admin-role">Administrator</span>

          <button
            type="button"
            className="admin-refresh"
            onClick={fetchDashboardData}
            disabled={loading}
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>
      </header>

      <section className="admin-content">
        {/* Dashboard introduction */}
        <div className="admin-heading">
          <div>
            <p className="admin-eyebrow">ADMINISTRATION</p>

            <h1>Complaint Management</h1>

            <p>
              Review reported issues, assign workers, and monitor
              resolution progress.
            </p>
          </div>
        </div>

        {/* Summary cards */}
        <div className="admin-stats">
          <article className="admin-stat">
            <p>Total complaints</p>
            <h2>{stats.total}</h2>
          </article>

          <article className="admin-stat">
            <p>New reports</p>
            <h2>{stats.reported}</h2>
          </article>

          <article className="admin-stat">
            <p>In progress</p>
            <h2>{stats.inProgress}</h2>
          </article>

          <article className="admin-stat">
            <p>Resolved</p>
            <h2>{stats.resolved}</h2>
          </article>
        </div>

        {/* Worker assignment feedback */}
        {assignError && (
          <p className="admin-error" role="alert">
            {assignError}
          </p>
        )}

        {assignSuccess && (
          <p className="admin-message" role="status">
            {assignSuccess}
          </p>
        )}

        {/* Complaint management section */}
        <section className="admin-table-section">
          <div className="admin-table-heading">
            <h2>All complaints</h2>
            <span>{filteredComplaints.length} matching</span>
          </div>

          {/* Search, filters and sorting */}
          <div className="admin-filters">
            <input
              type="search"
              placeholder="Search by issue or location..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              aria-label="Search complaints by title or location"
            />

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter complaints by status"
            >
              <option value="ALL">All statuses</option>
              <option value="REPORTED">Reported</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="ASSIGNED">Assigned</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="RESOLVED">Resolved</option>
              <option value="VERIFIED">Verified</option>
              <option value="REOPENED">Reopened</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              aria-label="Filter complaints by category"
            >
              <option value="ALL">All categories</option>

              {categories.map((category) => (
                <option key={category} value={category}>
                  {category.replaceAll("_", " ")}
                </option>
              ))}
            </select>

            {/* Sorting options */}
            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              aria-label="Sort complaints"
            >
              <option value="NEWEST">Newest first</option>
              <option value="OLDEST">Oldest first</option>
              <option value="HIGHEST_PRIORITY">Highest priority</option>
              <option value="LOWEST_PRIORITY">Lowest priority</option>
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

          {/* Loading, error and empty states */}
          {loading ? (
            <p className="admin-message">
              Loading dashboard data...
            </p>
          ) : error ? (
            <p className="admin-error" role="alert">
              {error}
            </p>
          ) : filteredComplaints.length === 0 ? (
            <p className="admin-message">
              {complaints.length === 0
                ? "No complaints have been reported yet."
                : "No complaints match your search or filters."}
            </p>
          ) : (
            <>
              {/* Complaints table */}
              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Issue</th>
                      <th>Category</th>
                      <th>Location</th>
                      <th>Reported by</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th>Assigned worker</th>
                      <th>Details</th>
                    </tr>
                  </thead>

                  <tbody>
                    {paginatedComplaints.map((complaint) => {
                      // Normalize status before comparing values.
                      const normalizedStatus =
                        complaint.status?.toUpperCase() || "";

                      // Determine whether the admin can assign a worker.
                      const canAssign =
                        !complaint.assignedTo &&
                        ["UNDER_REVIEW", "REOPENED"].includes(
                          normalizedStatus
                        );

                      const assignedWorker = complaint.assignedTo;

                      return (
                        <tr key={complaint._id}>
                          <td>
                            <strong>{complaint.title}</strong>
                          </td>

                          <td>{complaint.category}</td>

                          <td>{complaint.location}</td>

                          <td>
                            {complaint.reportedBy?.name || "Unknown"}
                          </td>

                          <td>
                            {complaint.priority || "MEDIUM"}
                          </td>

                          {/* Display complaint status only */}
                          <td>
                            <span
                              className={`admin-status status-${normalizedStatus.toLowerCase()}`}
                            >
                              {normalizedStatus.replaceAll("_", " ")}
                            </span>
                          </td>

                          {/* Worker assignment */}
                          <td>
                            {assignedWorker ? (
                              <span>
                                {assignedWorker.name || "Worker assigned"}
                              </span>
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
                                  <option value="">Select worker</option>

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
                                  className="admin-refresh"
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
                              <span>Not assigned</span>
                            )}
                          </td>

                          {/* Open complete complaint details */}
                          <td>
                            <Link
                              to={`/complaints/${complaint._id}`}
                              state={{ from: "/admin" }}
                              className="admin-view-link"
                            >
                              View
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination controls */}
              <div className="admin-pagination">
                <p>
                  Showing{" "}
                  {(safeCurrentPage - 1) * PAGE_SIZE + 1}
                  {" – "}
                  {Math.min(
                    safeCurrentPage * PAGE_SIZE,
                    sortedComplaints.length
                  )}
                  {" of "}
                  {sortedComplaints.length} complaints
                </p>

                <div className="pagination-buttons">
                  <button
                    type="button"
                    onClick={goToPreviousPage}
                    disabled={safeCurrentPage === 1}
                  >
                    Previous
                  </button>

                  <span>
                    Page {safeCurrentPage} of {totalPages}
                  </span>

                  <button
                    type="button"
                    onClick={goToNextPage}
                    disabled={safeCurrentPage >= totalPages}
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
