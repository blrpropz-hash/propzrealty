import React from "react";
import AdminSidebar from "./AdminSidebar";
import { useAdminSessionGuard } from "@/hooks/useAdminSessionGuard";

interface AdminLayoutProps {
  children: React.ReactNode;
}

const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const ready = useAdminSessionGuard();

  if (!ready) {
    return null;
  }

  return (
    <div className="flex min-h-screen bg-mesh">
      <AdminSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="flex-1 overflow-auto p-6 md:p-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
