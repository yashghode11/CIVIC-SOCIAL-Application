import "./ui.css";

export default function Button({ variant = "primary", className = "", type = "button", ...props }) {
  return <button type={type} className={`ui-btn ui-btn-${variant} ${className}`} {...props} />;
}
