import React, { useCallback, useEffect, useState } from "react";
import { Phone, MessageCircle, Calendar, RefreshCw, Filter, Bot, MousePointerClick } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { apiClient } from "@/lib/apiClient";

const api = apiClient;

type CtaType = "call" | "whatsapp" | "book-visit" | "chatbot" | "other";

type CallTrackRow = {
  _id: string;
  project?: string;
  ctaType?: CtaType;
  clientTime?: string;
  pageUrl?: string;
  userAgent?: string;
  phone?: string;
  ipAddress?: string;
  createdAt?: string;
};

type TypeCount = { _id: string; count: number };

type ApiResponse = {
  data?: CallTrackRow[];
  total?: number;
  typeCounts?: TypeCount[];
};

const CTA_LABELS: Record<string, { label: string; icon: React.FC<{ className?: string }> ; color: string }> = {
  call:       { label: "Phone Calls",   icon: Phone,           color: "text-blue-600 bg-blue-50 border-blue-200" },
  whatsapp:   { label: "WhatsApp",      icon: MessageCircle,   color: "text-green-600 bg-green-50 border-green-200" },
  "book-visit": { label: "Book Visits", icon: Calendar,        color: "text-purple-600 bg-purple-50 border-purple-200" },
  chatbot:    { label: "Chatbot",       icon: Bot,             color: "text-orange-600 bg-orange-50 border-orange-200" },
  other:      { label: "Other CTAs",    icon: MousePointerClick, color: "text-gray-600 bg-gray-50 border-gray-200" },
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
  });
};

const CtaBadge = ({ type }: { type?: string }) => {
  const key = (type || "other") as CtaType;
  const meta = CTA_LABELS[key] || CTA_LABELS.other;
  const Icon = meta.icon;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.color}`}>
      <Icon className="h-3 w-3" />
      {meta.label}
    </span>
  );
};

const CallTracks: React.FC = () => {
  const [rows, setRows] = useState<CallTrackRow[]>([]);
  const [total, setTotal] = useState(0);
  const [typeCounts, setTypeCounts] = useState<TypeCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [projectSearch, setProjectSearch] = useState("");

  const load = useCallback(async (type = filterType, project = projectSearch) => {
    setLoading(true);
    setError("");
    try {
      const params: Record<string, string> = { limit: "200", page: "1" };
      if (type !== "all") params.ctaType = type;
      if (project.trim()) params.project = project.trim();

      const res = await api.get<ApiResponse>("/admin/call-tracks", { params });
      setRows(Array.isArray(res.data?.data) ? res.data.data : []);
      setTotal(typeof res.data?.total === "number" ? res.data.total : 0);
      if (Array.isArray(res.data?.typeCounts)) setTypeCounts(res.data.typeCounts);
    } catch {
      setError("Could not load CTA events. Sign in again if your session expired.");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [filterType, projectSearch]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalAll = typeCounts.reduce((s, t) => s + t.count, 0);

  const handleTypeFilter = (type: string) => {
    setFilterType(type);
    void load(type, projectSearch);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">CTA Tracking</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Every Call Now, WhatsApp, and Book Visit click tracked in real time.
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" className="gap-2" onClick={() => void load()} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <button
            type="button"
            onClick={() => handleTypeFilter("all")}
            className={`rounded-xl border p-4 text-left transition-all hover:shadow-sm ${filterType === "all" ? "border-primary bg-primary/5 ring-1 ring-primary/20" : "border-border bg-card"}`}
          >
            <p className="text-2xl font-bold">{totalAll}</p>
            <p className="mt-0.5 text-xs font-medium text-muted-foreground">All CTAs</p>
          </button>
          {Object.entries(CTA_LABELS).map(([key, meta]) => {
            const count = typeCounts.find(t => t._id === key)?.count ?? 0;
            const Icon = meta.icon;
            const isActive = filterType === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleTypeFilter(key)}
                className={`rounded-xl border p-4 text-left transition-all hover:shadow-sm ${isActive ? "border-primary bg-primary/5 ring-1 ring-primary/20" : "border-border bg-card"}`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-2xl font-bold">{count}</p>
                  <Icon className={`h-5 w-5 opacity-60 ${meta.color.split(" ")[0]}`} />
                </div>
                <p className="mt-0.5 text-xs font-medium text-muted-foreground">{meta.label}</p>
              </button>
            );
          })}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-sm">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Filter by project name…"
              value={projectSearch}
              onChange={(e) => setProjectSearch(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") void load(filterType, projectSearch); }}
              className="w-48 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
          {filterType !== "all" && (
            <button
              type="button"
              onClick={() => handleTypeFilter("all")}
              className="text-xs font-medium text-primary underline-offset-4 hover:underline"
            >
              Clear filter
            </button>
          )}
          <p className="ml-auto text-sm text-muted-foreground">
            Showing {rows.length} of {total} event{total !== 1 ? "s" : ""}
          </p>
        </div>

        {error ? (
          <div className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</div>
        ) : null}

        {/* Table */}
        {loading ? (
          <div className="rounded-lg border border-border bg-card p-10 text-center text-muted-foreground">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-muted/30 py-16 text-center">
            <MousePointerClick className="h-10 w-10 text-muted-foreground/60" strokeWidth={1.25} />
            <p className="text-muted-foreground">No CTA events recorded yet.</p>
            <p className="max-w-sm text-xs text-muted-foreground">
              Events appear here when users click Call Now, WhatsApp, or Book Visit on the site.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-card shadow-sm">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-border bg-muted/50">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3 font-semibold">Type</th>
                  <th className="whitespace-nowrap px-4 py-3 font-semibold">Project</th>
                  <th className="whitespace-nowrap px-4 py-3 font-semibold">Page</th>
                  <th className="whitespace-nowrap px-4 py-3 font-semibold">IP</th>
                  <th className="whitespace-nowrap px-4 py-3 font-semibold">When</th>
                  <th className="whitespace-nowrap px-4 py-3 font-semibold">Phone</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row._id} className="border-b border-border/80 last:border-0 hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3">
                      <CtaBadge type={row.ctaType} />
                    </td>
                    <td className="max-w-[200px] truncate px-4 py-3 font-medium" title={row.project || ""}>
                      {row.project?.trim() || <span className="text-muted-foreground">—</span>}
                    </td>
                    <td className="max-w-[260px] truncate px-4 py-3 text-muted-foreground" title={row.pageUrl || ""}>
                      {row.pageUrl ? (
                        <a href={row.pageUrl} className="text-primary underline-offset-4 hover:underline" target="_blank" rel="noreferrer">
                          {row.pageUrl.replace(/^https?:\/\/[^/]+/, "")}
                        </a>
                      ) : "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted-foreground">
                      {row.ipAddress || "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{formatWhen(row.createdAt)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm">{row.phone || <span className="text-muted-foreground">Guest</span>}</td>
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
