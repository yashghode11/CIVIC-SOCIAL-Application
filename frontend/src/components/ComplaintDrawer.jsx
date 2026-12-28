import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { addressOf, colorFor, label, pointOf } from "./complaintMeta";

// Native modal dialog: Esc, focus trapping and focus return come built in
export default function ComplaintDrawer({ complaint: c, workers, onClose, onAssign }) {
  const ref = useRef(null);
  const [workerId, setWorkerId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { if (!ref.current.open) ref.current.showModal(); }, []);

  const assign = async () => {
    setBusy(true);
    setError("");
    try { await onAssign(c._id, workerId); }
    catch (err) { setError(err.response?.data?.message || "Could not assign the worker. Try again."); }
    finally { setBusy(false); }
  };
  const photo = c.images?.[0];
  const point = pointOf(c);

  return (
    <dialog ref={ref} className="am-drawer" onClose={onClose} aria-labelledby="am-title">
      <button type="button" className="am-btn" onClick={() => ref.current.close()}>Close</button>
      <h2 id="am-title">{c.title}</h2>
      <p style={{ color: colorFor(c.status), fontWeight: 600 }}>{label(c.status)}</p>
      {photo ? <img src={photo.url || photo} alt={`Evidence for ${c.title}`} /> : <p className="am-muted">No photo attached</p>}
      <p>{c.description}</p>
      <dl>
        <dt>Category</dt><dd>{label(c.category)}</dd>
        <dt>Priority</dt><dd>{label(c.priority)}</dd>
        <dt>Reporter</dt><dd>{c.reportedBy?.name || "Unknown"}</dd>
        <dt>Worker</dt><dd>{c.assignedTo?.name || "Not assigned"}</dd>
        <dt>Address</dt><dd>{addressOf(c)}</dd>
        <dt>Coordinates</dt><dd>{point ? point.map((n) => n.toFixed(5)).join(", ") : "Location unpinned"}</dd>
      </dl>
      {["REPORTED", "UNDER_REVIEW"].includes(c.status) && !c.assignedTo && (
        <div className="am-assign">
          <select value={workerId} onChange={(e) => setWorkerId(e.target.value)} aria-label="Worker">
            <option value="">Choose a worker</option>
            {workers.map((w) => <option key={w._id} value={w._id}>{w.name}</option>)}
          </select>
          <button type="button" className="am-btn am-primary" disabled={!workerId || busy} onClick={assign}>
            {busy ? "Assigning" : "Assign worker"}
          </button>
        </div>
      )}
      {error && <p role="alert" className="am-error">{error}</p>}
      <Link to={`/complaints/${c._id}`}>Open full complaint</Link>
    </dialog>
  );
}
