import { Navigate } from "react-router-dom";
import { isAuthenticated, hasRole } from "../utils/auth";

export default function RoleRoute({ children, roles = [] }) {
  if (!isAuthenticated()) {
    return <Navigate to="/auth" replace />;
  }

  if (!hasRole(...roles)) {
    return <Navigate to="/" replace />;
  }

  return children;
}