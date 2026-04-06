import React from "react";
import { Navigate } from "react-router-dom";
import { clearAuthSession, isAuthTokenExpired } from "@/services/authService";

interface RequireAdminRouteProps {
  children: React.ReactElement;
}

const hasAdminAccess = (token: string | null) => {
  const isLoggedIn = localStorage.getItem("adminLoggedIn") === "true";
  const rawUser = localStorage.getItem("user");

  if (!isLoggedIn || !token || !rawUser) {
    return false;
  }

  if (isAuthTokenExpired(token)) {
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
  const token = localStorage.getItem("token");

  if (!hasAdminAccess(token)) {
    if (token && isAuthTokenExpired(token)) {
      clearAuthSession();
    }
    return <Navigate to="/admin/login" replace />;
  }

  return children;
};

export default RequireAdminRoute;
