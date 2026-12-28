import { useEffect, useState } from "react";
import api from "../services/api";
import ComplaintMap from "./ComplaintMap";
import ComplaintDrawer from "./ComplaintDrawer";
import { addressOf, colorFor, label, pointOf } from "./complaintMeta";
import "./AdminMap.css";

const MAX_PAGES = 10; // 500 complaints

export default function AdminMapPanel({ search, status, category, version, workers, onAssigned }) {
  const [data, setData] = useState({ items: [], total: 0, loading: true, error: "" });
  const [selectedId, setSelectedId] = useState(null);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState("map");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let stale = false;
    const load = async () => {
      const params = { limit: 50, search, sort: "newest" };
      if (status !== "ALL") params.status = status;
      if (category !== "ALL") params.category = category;
      try {
        let items = [], total = 0, pages = 1;
        for (let page = 1; page <= Math.min(pages, MAX_PAGES); page++) {
          const { data: body } = await api.get("/complaints/all", { params: { ...params, page } });
          items = items.concat(body.complaints || []);
          total = body.pagination?.totalComplaints ?? items.length;
          pages = body.pagination?.totalPages ?? 1;
        }
        if (!stale) setData({ items, total, loading: false, error: "" });
      } catch (err) {
        if (!stale) setData((d) => ({ ...d, loading: false, error: err.response?.data?.message || "Could not load the map." }));
      }
    };
    load();
    return () => { stale = true; };
  }, [search, status, category, version, reload]);

  const { items, total, loading, error } = data;
  const selected = items.find((c) => c._id === selectedId);
  const unpinned = items.filter((c) => !pointOf(c)).length;
  const select = (id) => { setSelectedId(id); setOpen(true); };

  useEffect(() => {
    document.getElementById(`am-row-${selectedId}`)?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);

  const assign = async (id, workerId) => {
    await api.patch(`/complaints/${id}/assign`, { workerId });
    setReload((n) => n + 1);
    onAssigned();
  };

  return (
    <section className="am" aria-label="Complaint map">
      <header>
        <h2>Complaint map</h2>
        <p className="am-muted" aria-live="polite">
          {loading ? "Loading complaints" : `${items.length} of ${total} shown, ${unpinned} without a location`}
        </p>
        <button type="button" className="am-btn am-toggle" onClick={() => setView(view === "map" ? "list" : "map")}>
          {view === "map" ? "Show list" : "Show map"}
        </button>
      </header>
      {error && <p role="alert" className="am-error">{error} <button type="button" className="am-btn" onClick={() => setReload((n) => n + 1)}>Retry</button></p>}
      <div className={`am-body am-view-${view}`}>
        <ComplaintMap complaints={items} selectedId={selectedId} onSelect={select} />
        <ul className="am-list">
          {!loading && !items.length && <li className="am-muted">No complaints match these filters.</li>}
          {items.map((c) => (
            <li key={c._id} id={`am-row-${c._id}`}>
              <button type="button" aria-current={c._id === selectedId} onClick={() => select(c._id)}>
                <strong><span className="am-dot" style={{ background: colorFor(c.status) }} />{c.title}</strong>
                <span className="am-muted">{label(c.status)}, {pointOf(c) ? addressOf(c) : "Location unpinned"}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {open && selected && (
        <ComplaintDrawer key={selected._id} complaint={selected} workers={workers}
          onClose={() => setOpen(false)} onAssign={assign} />
      )}
    </section>
  );
}
