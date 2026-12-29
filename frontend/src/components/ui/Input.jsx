import { useId } from "react";
import "./ui.css";

export default function Input({ label, hint, ...props }) {
  const hintId = useId();
  return (
    <label className="ui-field">
      {label}
      <input aria-describedby={hint ? hintId : undefined} {...props} />
      {hint && <small id={hintId}>{hint}</small>}
    </label>
  );
}
