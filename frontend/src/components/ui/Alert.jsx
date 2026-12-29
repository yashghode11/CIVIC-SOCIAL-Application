import "./ui.css";

export default function Alert({ tone = "error", children }) {
  if (!children) return null;
  return <p className={`ui-alert ui-alert-${tone}`} role={tone === "error" ? "alert" : "status"}>{children}</p>;
}
