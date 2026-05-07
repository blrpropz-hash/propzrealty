import React from "react";
import { Navigate } from "react-router-dom";
import { isDeveloperLoggedIn } from "@/services/developerService";

interface RequireDeveloperRouteProps {
  children: React.ReactElement;
}

const RequireDeveloperRoute: React.FC<RequireDeveloperRouteProps> = ({ children }) => {
  if (!isDeveloperLoggedIn()) {
    return <Navigate to="/developer/login" replace />;
  }
  return children;
};

export default RequireDeveloperRoute;
