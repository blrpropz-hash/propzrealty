import React from "react";
import { useAdminSessionGuard } from "@/hooks/useAdminSessionGuard";

interface RequireAdminRouteProps {
  children: React.ReactElement;
}

const RequireAdminRoute: React.FC<RequireAdminRouteProps> = ({ children }) => {
  const ready = useAdminSessionGuard();

  if (!ready) {
    return null;
  }

  return children;
};

export default RequireAdminRoute;
