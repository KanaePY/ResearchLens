import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export function ProtectedRoute({ children, adminOnly = false }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="state-box" style={{ paddingTop: 96 }}>
        <h3>Loading your workspace…</h3>
        <p>Checking session credentials.</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (adminOnly && !isAdmin) {
    return (
      <div className="panel panel-pad state-box">
        <h3>Administrator access required</h3>
        <p>Your account does not have permission to view this page.</p>
      </div>
    );
  }

  return children;
}
