import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { clearAuthSession, fetchSessionUser } from "@/services/authService";

const hasAdminAccessLocal = () => {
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

/** Confirms admin session via API (MFA-verified JWT), not localStorage alone. */
export function useAdminSessionGuard(): boolean {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const verify = async () => {
      if (!hasAdminAccessLocal()) {
        clearAuthSession();
        navigate("/admin/login", { replace: true });
        return;
      }

      try {
        const data = await fetchSessionUser();
        if (cancelled) return;

        if (data.user?.role !== "admin" || data.session?.mfaVerified !== true) {
          clearAuthSession();
          navigate("/admin/login", { replace: true });
          return;
        }

        setReady(true);
      } catch {
        if (cancelled) return;
        clearAuthSession();
        navigate("/admin/login", { replace: true });
      }
    };

    void verify();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  return ready;
}
