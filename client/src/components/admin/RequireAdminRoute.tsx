import React from "react";
import { Navigate } from "react-router-dom";
import { clearAuthSession } from "@/services/authService";

interface RequireAdminRouteProps {
  children: React.ReactElement;
}

const hasAdminAccess = () => {
  const isLoggedIn = localStorage.getItem("adminLoggedIn") === "true";
  const rawUser = localStorage.getItem("user");

  if (!isLoggedIn || !rawUser) {
    return false;
  }

  try {
    const user = JSON.parse(rawUser) as { role?: string };
    return user?.role === "admin";
  } catch {
    localStorage.removeItem("user");
    return false;
  }
};

const RequireAdminRoute: React.FC<RequireAdminRouteProps> = ({ children }) => {
  if (!hasAdminAccess()) {
    clearAuthSession();
    return <Navigate to="/admin/login" replace />;
  }

  return children;
};

export default RequireAdminRoute;
