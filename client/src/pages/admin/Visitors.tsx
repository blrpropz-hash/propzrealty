import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Copy, Globe, RefreshCw, Search, Users } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import { apiClient } from "@/lib/apiClient";

type ActiveSessionRow = {
  _id: string;
  sessionId?: string;
  userName?: string;
  role?: string;
  currentPath?: string;
  ipAddress?: string;
  userAgent?: string;
  isAuthenticated?: boolean;
  lastSeenAt?: string;
};

type PageVisitRow = {
  _id: string;
  path?: string;
  pageUrl?: string;
  ipAddress?: string;
  sessionId?: string;
  userName?: string;
  isAuthenticated?: boolean;
  phone?: string;
  durationSeconds?: number;
  createdAt?: string;
};

type UniqueIpRow = {
  ipAddress: string;
  pageViews: number;
  sessionCount: number;
  firstSeen?: string;
  lastSeen?: string;
  lastPath?: string;
  paths?: string[];
  isGuest?: boolean;
  ctaClicks: number;
  ctaTypes?: string[];
  lastCta?: string;
};

const formatWhen = (iso?: string) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
};

const Visitors: React.FC = () => {
  const [sessions, setSessions] = useState<ActiveSessionRow[]>([]);
  const [visits, setVisits] = useState<PageVisitRow[]>([]);
  const [uniqueIps, setUniqueIps] = useState<UniqueIpRow[]>([]);
  const [ipListPlain, setIpListPlain] = useState<string[]>([]);
  const [visitTotal, setVisitTotal] = useState(0);
  const [guestVisitCount, setGuestVisitCount] = useState(0);
  const [uniqueIpCount, setUniqueIpCount] = useState(0);
  const [ipsWithCta, setIpsWithCta] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [guestOnly, setGuestOnly] = useState(true);
  const [days, setDays] = useState(30);
  const [search, setSearch] = useState("");
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [sessionsRes, visitsRes, ipsRes] = await Promise.all([
        apiClient.get<{ data?: ActiveSessionRow[] }>("/admin/visitor-sessions", {
          params: { windowMinutes: "30" },
        }),
        apiClient.get<{ data?: PageVisitRow[]; total?: number; guestCount?: number }>(
          "/admin/page-visits",
          {
            params: {
              limit: "300",
              page: "1",
              ...(guestOnly ? { guestOnly: "1" } : {}),
            },
          },
        ),
        apiClient.get<{
          data?: UniqueIpRow[];
          totalUniqueIps?: number;
          ipsWithCtaClicks?: number;
          ipList?: string[];
        }>("/admin/visitor-ips", {
          params: {
            days: String(days),
            ...(guestOnly ? { guestOnly: "1" } : {}),
          },
        }),
      ]);
      setSessions(Array.isArray(sessionsRes.data?.data) ? sessionsRes.data.data : []);
      setVisits(Array.isArray(visitsRes.data?.data) ? visitsRes.data.data : []);
      setVisitTotal(Number(visitsRes.data?.total) || 0);
      setGuestVisitCount(Number(visitsRes.data?.guestCount) || 0);
      setUniqueIps(Array.isArray(ipsRes.data?.data) ? ipsRes.data.data : []);
      setUniqueIpCount(Number(ipsRes.data?.totalUniqueIps) || 0);
      setIpsWithCta(Number(ipsRes.data?.ipsWithCtaClicks) || 0);
      setIpListPlain(Array.isArray(ipsRes.data?.ipList) ? ipsRes.data.ipList : []);
    } catch {
      setError("Could not load visitor data. Deploy the latest API and refresh.");
      setSessions([]);
      setVisits([]);
      setUniqueIps([]);
      setIpListPlain([]);
    } finally {
      setLoading(false);
    }
  }, [guestOnly, days]);

  useEffect(() => {
    void load();
  }, [load]);

  const filteredUniqueIps = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return uniqueIps;
    return uniqueIps.filter((row) =>
      [row.ipAddress, row.lastPath, ...(row.paths || []), ...(row.ctaTypes || [])]
        .map((v) => String(v || "").toLowerCase())
        .some((text) => text.includes(q)),
    );
  }, [uniqueIps, search]);

  const filteredVisits = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return visits;
    return visits.filter((row) =>
      [row.path, row.ipAddress, row.sessionId, row.userName, row.pageUrl, row.phone]
        .map((v) => String(v || "").toLowerCase())
        .some((text) => text.includes(q)),
    );
  }, [visits, search]);

  const guestSessions = sessions.filter((s) => !s.isAuthenticated).length;

  const copyAllIps = async () => {
    const text = ipListPlain.join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Website visitors</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Unique IPs from your site (deduplicated). Compare with Meta Ads — Meta often counts more
              (bots, pre-JS bounces, iOS blocks).
            </p>
          </div>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}

        <div className="flex flex-wrap items-center gap-3">
          <label className="text-sm font-medium">
            Period
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="ml-2 rounded-lg border px-2 py-1.5 text-sm"
            >
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
            </select>
          </label>
          <label className="inline-flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={guestOnly}
              onChange={(e) => setGuestOnly(e.target.checked)}
              className="rounded border-border"
            />
            Guests only (no login)
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border bg-card p-4 sm:col-span-2 lg:col-span-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">Unique IPs</p>
            <p className="mt-2 text-3xl font-bold">{uniqueIpCount}</p>
            <p className="text-xs text-muted-foreground">No repeats in list below</p>
          </div>
          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Page views logged</p>
            <p className="mt-2 text-2xl font-bold">{visitTotal}</p>
          </div>
          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">IPs that clicked CTA</p>
            <p className="mt-2 text-2xl font-bold text-emerald-700">{ipsWithCta}</p>
            <p className="text-xs text-muted-foreground">WhatsApp / Call / Visit</p>
          </div>
          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Live now (30m)</p>
            <p className="mt-2 text-2xl font-bold">{sessions.length}</p>
            <p className="text-xs text-muted-foreground">{guestSessions} guests</p>
          </div>
        </div>

        {/* Unique IPs — primary section */}
        <section className="space-y-3 rounded-2xl border border-primary/20 bg-primary/5 p-4 md:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-bold">All unique visitor IPs</h2>
              <p className="text-sm text-muted-foreground">
                {filteredUniqueIps.length} IP{filteredUniqueIps.length !== 1 ? "s" : ""} shown
                {guestOnly ? " (guests only)" : ""} · last {days} days
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void copyAllIps()}
                disabled={!ipListPlain.length}
                className="inline-flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm font-semibold hover:bg-muted disabled:opacity-50"
              >
                <Copy className="h-4 w-4" />
                {copied ? "Copied!" : "Copy all IPs"}
              </button>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter by IP or page…"
                  className="rounded-lg border bg-card py-2 pl-8 pr-3 text-sm"
                />
              </div>
            </div>
          </div>

          {ipListPlain.length > 0 ? (
            <div className="rounded-xl border bg-card p-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Plain list (one IP per line)
              </p>
              <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-all font-mono text-xs text-foreground">
                {filteredUniqueIps.map((r) => r.ipAddress).join("\n")}
              </pre>
            </div>
          ) : null}

          <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="min-w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">IP address</th>
                  <th className="px-3 py-2">Page views</th>
                  <th className="px-3 py-2">CTA clicks</th>
                  <th className="px-3 py-2">Last page</th>
                  <th className="px-3 py-2">Last seen</th>
                </tr>
              </thead>
              <tbody>
                {loading && filteredUniqueIps.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-3 py-8 text-center text-muted-foreground">
                      Loading…
                    </td>
                  </tr>
                ) : filteredUniqueIps.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-3 py-8 text-center text-muted-foreground">
                      No IPs logged yet. Visitors appear after you deploy the latest frontend + API restart.
                      Meta&apos;s 125+ count includes traffic we may not capture (ad preview, bots, blocked JS).
                    </td>
                  </tr>
                ) : (
                  filteredUniqueIps.map((row, index) => (
                    <tr key={row.ipAddress} className="border-t hover:bg-muted/20">
                      <td className="px-3 py-2 text-muted-foreground">{index + 1}</td>
                      <td className="px-3 py-2 font-mono text-xs font-semibold">{row.ipAddress}</td>
                      <td className="px-3 py-2">{row.pageViews || "—"}</td>
                      <td className="px-3 py-2">
                        {row.ctaClicks > 0 ? (
                          <span className="font-semibold text-emerald-700">
                            {row.ctaClicks}
                            {row.ctaTypes?.length ? (
                              <span className="ml-1 text-xs font-normal text-muted-foreground">
                                ({row.ctaTypes.join(", ")})
                              </span>
                            ) : null}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">0</span>
                        )}
                      </td>
                      <td className="max-w-[200px] truncate px-3 py-2" title={row.lastPath}>
                        {row.lastPath || "—"}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">{formatWhen(row.lastSeen)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            <h2 className="font-semibold">Active sessions</h2>
          </div>
          <div className="overflow-x-auto rounded-xl border">
            <table className="min-w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">Visitor</th>
                  <th className="px-3 py-2">IP</th>
                  <th className="px-3 py-2">Current page</th>
                  <th className="px-3 py-2">Last seen</th>
                </tr>
              </thead>
              <tbody>
                {sessions.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-center text-muted-foreground">
                      No active visitors in the last 30 minutes.
                    </td>
                  </tr>
                ) : (
                  sessions.map((row) => (
                    <tr key={row._id} className="border-t">
                      <td className="px-3 py-2">
                        <span className="font-medium">{row.userName || "Guest"}</span>
                      </td>
                      <td className="px-3 py-2 font-mono text-xs">{row.ipAddress || "—"}</td>
                      <td className="max-w-[220px] truncate px-3 py-2">{row.currentPath || "/"}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{formatWhen(row.lastSeenAt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-primary" />
            <h2 className="font-semibold">Raw page visit log</h2>
          </div>
          <div className="overflow-x-auto rounded-xl border">
            <table className="min-w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">Time</th>
                  <th className="px-3 py-2">IP</th>
                  <th className="px-3 py-2">Page</th>
                  <th className="px-3 py-2">Duration</th>
                </tr>
              </thead>
              <tbody>
                {filteredVisits.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-center text-muted-foreground">
                      No raw visits yet.
                    </td>
                  </tr>
                ) : (
                  filteredVisits.map((row) => (
                    <tr key={row._id} className="border-t">
                      <td className="px-3 py-2 whitespace-nowrap">{formatWhen(row.createdAt)}</td>
                      <td className="px-3 py-2 font-mono text-xs">{row.ipAddress || "—"}</td>
                      <td className="max-w-[260px] truncate px-3 py-2">{row.path || "/"}</td>
                      <td className="px-3 py-2">{row.durationSeconds ? `${row.durationSeconds}s` : "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
};

export default Visitors;
