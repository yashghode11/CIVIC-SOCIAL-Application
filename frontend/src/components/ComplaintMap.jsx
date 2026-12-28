import { useEffect, useMemo } from "react";
import { MapContainer, TileLayer, CircleMarker, Tooltip, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { colorFor, label, pointOf } from "./complaintMeta";

// Fan out pins that share the same spot so each one stays clickable
function spread(complaints) {
  const seen = new Map();
  return complaints.flatMap((c) => {
    const p = pointOf(c);
    if (!p) return [];
    const key = p.map((n) => n.toFixed(5)).join();
    const i = seen.get(key) || 0;
    seen.set(key, i + 1);
    const r = i ? 0.00012 * Math.ceil(i / 8) : 0;
    return [{ c, position: [p[0] + r * Math.sin((i * Math.PI) / 4), p[1] + r * Math.cos((i * Math.PI) / 4)] }];
  });
}

function Viewport({ pins, selectedId }) {
  const map = useMap();
  useEffect(() => {
    if (pins.length) map.fitBounds(pins.map((p) => p.position), { padding: [32, 32], maxZoom: 15 });
  }, [map, pins]);
  useEffect(() => {
    const hit = pins.find((p) => p.c._id === selectedId);
    if (hit) map.setView(hit.position, Math.max(map.getZoom(), 16));
  }, [map, pins, selectedId]);
  // Leaflet must re-measure after the mobile Map/List toggle
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}

export default function ComplaintMap({ complaints, selectedId, onSelect }) {
  const pins = useMemo(() => spread(complaints), [complaints]);
  return (
    <MapContainer center={[18.5204, 73.8567]} zoom={11} className="am-map">
      <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
      {pins.map(({ c, position }) => (
        <CircleMarker key={c._id} center={position}
          radius={c._id === selectedId ? 13 : ["HIGH", "CRITICAL"].includes(c.priority) ? 10 : 7}
          pathOptions={{ color: c._id === selectedId ? "#0f1b2d" : "#fff", weight: 2, fillColor: colorFor(c.status), fillOpacity: 1 }}
          eventHandlers={{ click: () => onSelect(c._id) }}>
          <Tooltip>{c.title} ({label(c.status)})</Tooltip>
        </CircleMarker>
      ))}
      <Viewport pins={pins} selectedId={selectedId} />
    </MapContainer>
  );
}
