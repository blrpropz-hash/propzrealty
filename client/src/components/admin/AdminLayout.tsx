import React from "react";
import { useNavigate } from "react-router-dom";
import AdminSidebar from "./AdminSidebar";

interface AdminLayoutProps {
  children: React.ReactNode;
}

const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const navigate = useNavigate();

  React.useEffect(() => {
    const isLoggedIn = localStorage.getItem("adminLoggedIn");
    const token = localStorage.getItem("token");
    const rawUser = localStorage.getItem("user");
    let user: { role?: string } | null = null;

    if (rawUser) {
      try {
        user = JSON.parse(rawUser) as { role?: string } | null;
      } catch {
        localStorage.removeItem("user");
      }
    }

    if (!isLoggedIn || !token || user?.role !== "admin") {
      navigate("/admin/login", { replace: true });
    }
  }, [navigate]);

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
