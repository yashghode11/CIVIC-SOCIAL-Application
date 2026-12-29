import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import api from "../services/api";
import { HOME_BY_ROLE } from "../services/roles";
import Button from "./ui/Button";

// Improves navigation only. The backend still enforces every permission.
export default function ProtectedRoute({ roles, children }) {
  const [session, setSession] = useState({ status: "loading" });

  useEffect(() => {
    let stale = false;
    api.get("/auth/me")
      .then(({ data }) => !stale && setSession({ status: "ok", user: data.user }))
      .catch((err) => !stale && setSession({ status: [401, 404].includes(err.response?.status) ? "guest" : "error" }));
    return () => { stale = true; };
  }, []);

  if (session.status === "loading") return <p className="page-state" role="status">Checking your session</p>;
  if (session.status === "guest") return <Navigate to="/login" replace />;
  if (session.status === "error") {
    return (
      <div className="page-state" role="alert">
        <p>The server did not respond. It may still be waking up.</p>
        <Button onClick={() => window.location.reload()}>Try again</Button>
      </div>
    );
  }
  if (roles && !roles.includes(session.user?.role)) {
    return <Navigate to={HOME_BY_ROLE[session.user?.role] || "/login"} replace />;
  }
  return children;
}
