export const STATUS_COLORS = {
  REPORTED: "#b45309", UNDER_REVIEW: "#7c3aed", ASSIGNED: "#1d4ed8",
  IN_PROGRESS: "#0e7490", RESOLVED: "#047857", REJECTED: "#b91c1c",
};
export const colorFor = (s) => STATUS_COLORS[s] || "#526075";
export const label = (s) => (s || "Unknown").replaceAll("_", " ").toLowerCase().replace(/^./, (c) => c.toUpperCase());
export const addressOf = (c) => c.locationDetails?.address || c.location || "Address unavailable";

// Stored as GeoJSON [lng, lat]; Leaflet needs [lat, lng]
export const pointOf = (c) => {
  const [lng, lat] = c.locationDetails?.coordinates?.coordinates || [];
  return Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : null;
};
