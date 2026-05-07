import React, { useEffect, useMemo, useState } from "react";
import { Activity, RefreshCw, Search } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import { apiClient } from "@/lib/apiClient";

type ActivityItem = {
  _id: string;
  action: string;
  entityType?: string;
  entityName?: string;
  details?: string;
  userName?: string;
  ipAddress?: string;
  sessionId?: string;
  isAuthenticated?: boolean;
  createdAt: string;
};

const formatDateTime = (value?: string) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const AdminActivities: React.FC = () => {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [authType, setAuthType] = useState<"all" | "guest" | "logged-in">("all");

  const loadActivities = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiClient.get("/admin/activities", {
        params: { page: "1", limit: "400" },
      });
      const data = Array.isArray(res.data?.data) ? res.data.data : [];
      setActivities(data);
    } catch {
      setError("Could not load activity logs.");
      setActivities([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadActivities();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activities.filter((item) => {
      if (authType === "guest" && item.isAuthenticated) return false;
      if (authType === "logged-in" && !item.isAuthenticated) return false;
      if (!q) return true;
      const text = [
        item.action,
        item.entityType,
        item.entityName,
        item.details,
        item.userName,
        item.ipAddress,
        item.sessionId,
      ]
        .map((v) => String(v || ""))
        .join(" ")
        .toLowerCase();
      return text.includes(q);
    });
  }, [activities, search, authType]);

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">User Actions</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Full activity trail for guest and logged-in users with IP tracking.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadActivities()}
            className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-[1fr_auto]">
          <div className="flex items-center gap-2 rounded-lg border bg-background px-3 py-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search action, user, IP, session..."
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>
          <select
            value={authType}
            onChange={(e) => setAuthType(e.target.value as "all" | "guest" | "logged-in")}
            className="rounded-lg border bg-background px-3 py-2 text-sm"
          >
            <option value="all">All</option>
            <option value="guest">Guest only</option>
            <option value="logged-in">Logged-in only</option>
          </select>
        </div>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading actions...</p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground">No actions found.</p>
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => (
              <div key={item._id} className="rounded-xl border bg-card p-3">
                <div className="mb-1.5 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded bg-muted px-2 py-0.5 text-[11px] font-semibold text-foreground">
                    <Activity className="h-3 w-3" />
                    {item.action}
                  </span>
                  <span className={`rounded px-2 py-0.5 text-[11px] font-medium ${item.isAuthenticated ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                    {item.isAuthenticated ? "Logged-in" : "Guest"}
                  </span>
                  {item.ipAddress ? (
                    <span className="rounded bg-background px-2 py-0.5 text-[11px] text-muted-foreground">IP {item.ipAddress}</span>
                  ) : null}
                  {item.sessionId ? (
                    <span className="rounded bg-background px-2 py-0.5 text-[11px] text-muted-foreground">Session {item.sessionId.slice(0, 14)}</span>
                  ) : null}
                </div>
                <p className="text-sm font-medium text-foreground">{item.details || item.entityName || "Activity recorded"}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.userName || "Guest"} · {item.entityType || "unknown"} · {formatDateTime(item.createdAt)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminActivities;
