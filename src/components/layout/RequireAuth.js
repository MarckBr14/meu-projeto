import { Navigate, Outlet } from "react-router-dom";
import { getAccessToken } from "../../services/auth";

export default function RequireAuth() {
  return getAccessToken() ? <Outlet /> : <Navigate to="/login" replace />;
}
