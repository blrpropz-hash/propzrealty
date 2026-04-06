import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { Phone, RefreshCw } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { getApiBaseUrl } from "@/lib/apiBase";

const api = axios.create({ baseURL: getApiBaseUrl() });
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    if (config.headers && typeof (config.headers as { set?: (key: string, value: string) => void }).set === "function") {
      (config.headers as { set: (key: string, value: string) => void }).set("Authorization", `Bearer ${token}`);
    } else {
      config.headers = { Authorization: `Bearer ${token}` } as never;
    }
  }
  return config;
});

type CallTrackRow = {
  _id: string;
  project?: string;
  clientTime?: string;
  pageUrl?: string;
  userAgent?: string;
  ip?: string;
  createdAt?: string;
};

const formatWhen = (iso?: string) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
};

const CallTracks: React.FC = () => {
  const [rows, setRows] = useState<CallTrackRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get<{ data?: CallTrackRow[]; total?: number }>("/api/admin/call-tracks", {
        params: { limit: 200, page: 1 },
      });
      setRows(Array.isArray(res.data?.data) ? res.data.data : []);
      setTotal(typeof res.data?.total === "number" ? res.data.total : 0);
    } catch {
      setError("Could not load call events. Sign in again if your session expired.");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Call Now clicks</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Tracked from <code className="rounded bg-muted px-1 py-0.5 text-xs">data-project</code> on tel links (
              <code className="rounded bg-muted px-1 py-0.5 text-xs">POST /api/track-call</code>
              ).
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" className="gap-2" onClick={() => void load()} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        {error ? (
          <div className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</div>
        ) : null}

        <p className="text-sm text-muted-foreground">
          Showing {rows.length} of {total} event{total === 1 ? "" : "s"} (newest first).
        </p>

        {loading ? (
          <div className="rounded-lg border border-border bg-card p-10 text-center text-muted-foreground">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-muted/30 py-16 text-center">
            <Phone className="h-10 w-10 text-muted-foreground/60" strokeWidth={1.25} />
            <p className="text-muted-foreground">No call clicks recorded yet.</p>
            <p className="max-w-md text-xs text-muted-foreground">
              When users tap “Call Now” on pages that send beacons to your API, events will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-card shadow-sm">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead className="border-b border-border bg-muted/50">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3 font-semibold">Project</th>
                  <th className="whitespace-nowrap px-4 py-3 font-semibold">Page URL</th>
                  <th className="whitespace-nowrap px-4 py-3 font-semibold">Client time</th>
                  <th className="whitespace-nowrap px-4 py-3 font-semibold">Received</th>
                  <th className="whitespace-nowrap px-4 py-3 font-semibold">IP</th>
                  <th className="min-w-[200px] px-4 py-3 font-semibold">User agent</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row._id} className="border-b border-border/80 last:border-0">
                    <td className="max-w-[180px] truncate px-4 py-3 font-medium" title={row.project || ""}>
                      {row.project?.trim() || "—"}
                    </td>
                    <td className="max-w-[280px] truncate px-4 py-3 text-muted-foreground" title={row.pageUrl || ""}>
                      {row.pageUrl ? (
                        <a href={row.pageUrl} className="text-primary underline-offset-4 hover:underline" target="_blank" rel="noreferrer">
                          {row.pageUrl}
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{formatWhen(row.clientTime)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{formatWhen(row.createdAt)}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted-foreground">{row.ip || "—"}</td>
                    <td className="max-w-xs truncate px-4 py-3 text-xs text-muted-foreground" title={row.userAgent || ""}>
                      {row.userAgent || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default CallTracks;
