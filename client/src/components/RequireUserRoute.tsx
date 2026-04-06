import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { clearAuthSession, getAuthToken, getStoredUser, isAuthTokenExpired } from "@/services/authService";

interface RequireUserRouteProps {
  children: React.ReactElement;
}

const RequireUserRoute: React.FC<RequireUserRouteProps> = ({ children }) => {
  const location = useLocation();
  const token = getAuthToken();
  const user = getStoredUser();

  if (!token || !user) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }

  if (isAuthTokenExpired(token)) {
    clearAuthSession();
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }

  return children;
};

export default RequireUserRoute;
