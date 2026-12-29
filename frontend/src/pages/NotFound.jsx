import { Link } from "react-router-dom";
import "../components/ui/ui.css";

export default function NotFound() {
  return (
    <main className="page-state">
      <h1>Page not found</h1>
      <p>Check the address, or go back to the start.</p>
      <Link to="/">Go to home page</Link>
    </main>
  );
}
