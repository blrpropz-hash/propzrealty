import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { isSiteUserLoggedIn } from "@/services/authService";

interface RequireUserRouteProps {
  children: React.ReactElement;
}

const RequireUserRoute: React.FC<RequireUserRouteProps> = ({ children }) => {
  const location = useLocation();

  if (!isSiteUserLoggedIn()) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }

  return children;
};

export default RequireUserRoute;
