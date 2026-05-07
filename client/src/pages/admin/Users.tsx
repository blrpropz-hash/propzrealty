import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  RefreshCw,
  Users,
  Radio,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import { apiClient } from "@/lib/apiClient";

const api = apiClient;

type AdminUser = {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: "user" | "admin" | "agent" | "developer";
  createdAt?: string;
};

type UserActivity = {
  _id: string;
  action: string;
  entityType: string;
  entityId?: string;
  entityName?: string;
  details?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  sessionId?: string;
  isAuthenticated?: boolean;
  createdAt: string;
};

const ACTION_FILTERS = ["all", "shortlist", "compare", "filter", "site-visit"] as const;

type RealtimeSummary = {
  activeWindowMinutes: number;
  activeUsersNow: number;
  activeGuestsNow: number;
  topActiveUsers: Array<{ _id: string; userName: string; currentPath: string; lastSeenAt: string }>;
};

const formatDateTime = (value?: string) => {
  if (!value) {
    return "-";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const AdminUsers: React.FC = () => {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [projectNameMap, setProjectNameMap] = useState<Record<string, string>>({});
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [activities, setActivities] = useState<UserActivity[]>([]);
  const [loadingActivities, setLoadingActivities] = useState(false);
  const [error, setError] = useState("");
  const [bannerMessage, setBannerMessage] = useState("");
  const [search, setSearch] = useState("");
  const [activitySearch, setActivitySearch] = useState("");
  const [activityFilter, setActivityFilter] = useState<(typeof ACTION_FILTERS)[number]>("all");
  const activitiesRequestSeqRef = useRef(0);
  const [realtimeSummary, setRealtimeSummary] = useState<RealtimeSummary | null>(null);

  useEffect(() => {
    const loadUsers = async () => {
      setLoadingUsers(true);
      setError("");
      try {
        const res = await api.get("/admin/users");
        const data: AdminUser[] = res.data?.data || [];
        setUsers(data);
        if (data.length > 0) {
          setSelectedUserId((prev) => prev || data[0]._id);
        }
      } catch {
        setError("Failed to load users.");
      } finally {
        setLoadingUsers(false);
      }
    };

    void loadUsers();
  }, []);

  useEffect(() => {
    const loadRealtimeSummary = async () => {
      try {
        const res = await api.get("/admin/realtime/summary");
        setRealtimeSummary(res.data?.data || null);
      } catch {
        setRealtimeSummary(null);
      }
    };

    void loadRealtimeSummary();
    const timer = window.setInterval(() => {
      void loadRealtimeSummary();
    }, 30000);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const loadProjects = async () => {
      try {
        const res = await api.get("/admin/projects");
        const projects = Array.isArray(res.data?.data) ? res.data.data : [];

        const nextMap: Record<string, string> = {};
        for (const project of projects) {
          const id = String(project?._id || "").trim();
          const name = String(project?.name || "").trim();
          if (id && name) {
            nextMap[id] = name;
          }
        }

        setProjectNameMap(nextMap);
      } catch {
        setProjectNameMap({});
      }
    };

    void loadProjects();
  }, []);

  useEffect(() => {
    const loadActivities = async () => {
      if (!selectedUserId) {
        setActivities([]);
        return;
      }

      activitiesRequestSeqRef.current += 1;
      const requestSeq = activitiesRequestSeqRef.current;

      setLoadingActivities(true);
      setActivities([]);
      try {
        const res = await api.get(`/admin/users/${selectedUserId}/activities`, {
          params: { page: "1", limit: "200" },
        });
        const data: UserActivity[] = res.data?.data || [];

        // Ignore stale responses when user selection changes quickly.
        if (requestSeq === activitiesRequestSeqRef.current) {
          setActivities(data);
        }
      } catch {
        if (requestSeq === activitiesRequestSeqRef.current) {
          setActivities([]);
        }
      } finally {
        if (requestSeq === activitiesRequestSeqRef.current) {
          setLoadingActivities(false);
        }
      }
    };

    void loadActivities();
  }, [selectedUserId]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users
      .filter((user) =>
      `${user.name} ${user.email} ${user.phone || ""}`.toLowerCase().includes(q),
    );
  }, [users, search]);

  const selectedUser = users.find((user) => user._id === selectedUserId);

  const visibleActivities = useMemo(() => {
    if (activities.length <= 1) {
      return activities;
    }

    const deduped: UserActivity[] = [];

    for (const item of activities) {
      const last = deduped[deduped.length - 1];
      if (!last) {
        deduped.push(item);
        continue;
      }

      const sameAction = last.action === item.action;
      const sameEntityType = last.entityType === item.entityType;
      const sameEntityId = String(last.entityId || "") === String(item.entityId || "");
      const sameEntityName = String(last.entityName || "") === String(item.entityName || "");
      const sameDetails = String(last.details || "") === String(item.details || "");
      const lastTime = new Date(last.createdAt).getTime();
      const itemTime = new Date(item.createdAt).getTime();
      const withinSameMinute = Math.abs(lastTime - itemTime) <= 60 * 1000;

      if (sameAction && sameEntityType && sameEntityId && sameEntityName && sameDetails && withinSameMinute) {
        continue;
      }

      deduped.push(item);
    }

    return deduped;
  }, [activities]);

  const activityStats = useMemo(() => {
    const shortlist = visibleActivities.filter((item) => item.action.startsWith("shortlist.")).length;
    const compare = visibleActivities.filter((item) => item.action.startsWith("compare.")).length;
    const filters = visibleActivities.filter((item) => item.action === "filter.apply").length;
    const siteVisits = visibleActivities.filter((item) => item.action === "site-visit.booked").length;

    return {
      total: visibleActivities.length,
      shortlist,
      compare,
      filters,
      siteVisits,
    };
  }, [visibleActivities]);

  const resolveEntityName = (item: UserActivity) => {
    const entityName = String(item.entityName || "").trim();
    const entityId = String(item.entityId || "").trim();

    if (entityName && !/^[a-f0-9]{24}$/i.test(entityName)) {
      return entityName;
    }

    if (entityId && projectNameMap[entityId]) {
      return projectNameMap[entityId];
    }

    if (entityName && projectNameMap[entityName]) {
      return projectNameMap[entityName];
    }

    return entityName || entityId || "project";
  };

  const renderActivityText = (item: UserActivity) => {
    const metadata = item.metadata || {};
    const entity = resolveEntityName(item);

    const formatLakhs = (value: number) => {
      if (!Number.isFinite(value) || value <= 0) {
        return "0";
      }

      if (value >= 100) {
        const inCr = value / 100;
        const text = Number.isInteger(inCr) ? String(inCr) : inCr.toFixed(2).replace(/\.00$/, "");
        return `${text} Cr`;
      }

      return `${value} L`;
    };

    const formatPriceText = (min: number, max: number) => {
      const hasMin = Number.isFinite(min) && min > 0;
      const hasMax = Number.isFinite(max) && max > 0 && max < 500;

      if (!hasMin && !hasMax) {
        return "";
      }

      if (!hasMin && hasMax) {
        return `price: up to ${formatLakhs(max)}`;
      }

      if (hasMin && !hasMax) {
        return `price: from ${formatLakhs(min)}`;
      }

      return `price: ${formatLakhs(min)} to ${formatLakhs(max)}`;
    };

    if (item.action === "shortlist.add") {
      return `Shortlisted ${entity}`;
    }

    if (item.action === "shortlist.remove") {
      return `Removed ${entity} from shortlist`;
    }

    if (item.action === "compare.add") {
      const compareProjectNames = Array.isArray(metadata.compareProjectNames)
        ? metadata.compareProjectNames.map((name) => String(name || "").trim()).filter(Boolean)
        : [];
      if (compareProjectNames.length > 0) {
        return `Added ${entity} to compare: ${compareProjectNames.join(" vs ")}`;
      }
      return `Added ${entity} to compare`;
    }

    if (item.action === "compare.remove") {
      const compareProjectNames = Array.isArray(metadata.compareProjectNames)
        ? metadata.compareProjectNames.map((name) => String(name || "").trim()).filter(Boolean)
        : [];
      if (compareProjectNames.length > 0) {
        return `Removed ${entity}. Remaining compare set: ${compareProjectNames.join(" vs ")}`;
      }
      return `Removed ${entity} from compare`;
    }

    if (item.action === "compare.clear") {
      const previousCompareNames = Array.isArray(metadata.previousCompareNames)
        ? metadata.previousCompareNames.map((name) => String(name || "").trim()).filter(Boolean)
        : [];
      if (previousCompareNames.length > 0) {
        return `Cleared compare list: ${previousCompareNames.join(" vs ")}`;
      }
      return "Cleared compare list";
    }

    if (item.action === "filter.apply") {
      const parts: string[] = [];
      const search = String(metadata.searchQuery || "").trim();
      const area = String(metadata.area || "").trim();
      const type = String(metadata.type || "").trim();
      const bhk = String(metadata.bhk || "").trim();
      const possession = String(metadata.possession || "").trim();
      const min = Number(metadata.priceMin);
      const max = Number(metadata.priceMax);
      const resultCount = Number(metadata.resultCount);
      const totalProjects = Number(metadata.totalProjects);
      const appliedFilters =
        metadata.appliedFilters && typeof metadata.appliedFilters === "object"
          ? (metadata.appliedFilters as Record<string, unknown>)
          : {};

      const resolvedSearch = String(appliedFilters.searchQuery || search).trim();
      const resolvedArea = String(appliedFilters.area || area).trim();
      const resolvedType = String(appliedFilters.type || type).trim();
      const resolvedBhk = String(appliedFilters.bhk || bhk).trim();
      const resolvedPossession = String(appliedFilters.possession || possession).trim();

      if (resolvedSearch) parts.push(`search: ${resolvedSearch}`);
      if (resolvedArea && resolvedArea !== "all") parts.push(`area: ${resolvedArea}`);
      if (resolvedType && resolvedType !== "all") parts.push(`type: ${resolvedType}`);
      if (resolvedBhk && resolvedBhk !== "all") parts.push(`bhk: ${resolvedBhk}`);
      if (resolvedPossession && resolvedPossession !== "all") parts.push(`possession: ${resolvedPossession}`);

      const priceRangeData =
        appliedFilters.priceRange && typeof appliedFilters.priceRange === "object"
          ? (appliedFilters.priceRange as Record<string, unknown>)
          : null;
      const resolvedPriceMin = priceRangeData ? Number(priceRangeData.min) : min;
      const resolvedPriceMax = priceRangeData ? Number(priceRangeData.max) : max;

      const priceText = formatPriceText(resolvedPriceMin, resolvedPriceMax);
      if (priceText) parts.push(priceText);

      const resultsText =
        Number.isFinite(resultCount) && Number.isFinite(totalProjects)
          ? `${resultCount}/${totalProjects} results`
          : Number.isFinite(resultCount)
            ? `${resultCount} results`
            : "results updated";

      if (parts.length === 0) {
        return `Applied filters (no specific criteria) -> ${resultsText}`;
      }

      return `Applied filters (${parts.join(", ")}) -> ${resultsText}`;
    }

    if (item.action === "site-visit.booked") {
      const date = String(metadata.date || "").trim();
      const time = String(metadata.time || "").trim();
      const location = String(metadata.location || "").trim();
      const schedule = [date, time].filter(Boolean).join(" ");
      const locationText = location ? ` at ${location}` : "";
      return `Booked site visit for ${entity}${schedule ? ` on ${schedule}` : ""}${locationText}`;
    }

    return item.details || item.action;
  };

  const filteredActivities = useMemo(() => {
    const q = activitySearch.trim().toLowerCase();

    return visibleActivities
      .filter((item) => {
        if (activityFilter === "all") {
          return true;
        }

        if (activityFilter === "shortlist") {
          return item.action.startsWith("shortlist.");
        }

        if (activityFilter === "compare") {
          return item.action.startsWith("compare.");
        }

        if (activityFilter === "filter") {
          return item.action === "filter.apply";
        }

        if (activityFilter === "site-visit") {
          return item.action === "site-visit.booked";
        }

        return true;
      })
      .filter((item) => {
        if (!q) {
          return true;
        }

        const text = `${renderActivityText(item)} ${item.action} ${item.details || ""}`.toLowerCase();
        return text.includes(q);
      });
  }, [activityFilter, activitySearch, visibleActivities]);

  const totalCustomers = users.length;

  const refreshUsers = async () => {
    setLoadingUsers(true);
    setError("");
    try {
      const res = await api.get("/admin/users");
      const data: AdminUser[] = res.data?.data || [];
      setUsers(data);
      if (data.length > 0 && !data.find((item) => item._id === selectedUserId)) {
        setSelectedUserId(data[0]._id);
      }
    } catch {
      setError("Failed to refresh users.");
    } finally {
      setLoadingUsers(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="rounded-2xl border bg-gradient-to-r from-slate-50 via-white to-blue-50 p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Users Command Center</h1>
              <p className="text-sm text-gray-600 mt-1">Customer users only. Monitor per-user activity and live presence.</p>
            </div>
            <button
              onClick={refreshUsers}
              className="inline-flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              <RefreshCw size={15} />
              Refresh
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="rounded-xl border bg-white p-4">
            <p className="text-xs uppercase tracking-wide text-gray-500">Total Customers</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">{users.length}</p>
          </div>
          <div className="rounded-xl border bg-white p-4">
            <p className="text-xs uppercase tracking-wide text-gray-500">Active Now</p>
            <p className="mt-2 text-2xl font-bold text-emerald-700">{realtimeSummary?.activeUsersNow ?? 0}</p>
          </div>
          <div className="rounded-xl border bg-white p-4">
            <p className="text-xs uppercase tracking-wide text-gray-500">Guests Active</p>
            <p className="mt-2 text-2xl font-bold text-amber-700">{realtimeSummary?.activeGuestsNow ?? 0}</p>
          </div>
          <div className="rounded-xl border bg-white p-4">
            <p className="text-xs uppercase tracking-wide text-gray-500">Live Window</p>
            <p className="mt-2 text-2xl font-bold text-blue-700">{realtimeSummary?.activeWindowMinutes ?? 5}m</p>
          </div>
        </div>

        {error && <div className="bg-red-100 border border-red-300 text-red-700 px-4 py-3 rounded">{error}</div>}
        {bannerMessage && <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded">{bannerMessage}</div>}

        <div className="grid grid-cols-1 xl:grid-cols-[360px_1fr] gap-6">
          <div className="bg-white border rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2 rounded-lg border px-3 py-2">
              <Users size={15} className="text-gray-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search users..."
                className="w-full text-sm outline-none"
              />
            </div>
            {loadingUsers ? (
              <p className="text-sm text-gray-500">Loading users...</p>
            ) : filteredUsers.length === 0 ? (
              <p className="text-sm text-gray-500">No users found.</p>
            ) : (
              <div className="space-y-2 max-h-[600px] overflow-auto pr-1">
                {filteredUsers.map((user) => (
                  <button
                    key={user._id}
                    onClick={() => setSelectedUserId(user._id)}
                    className={`w-full text-left border rounded-lg p-3 transition-colors ${
                      selectedUserId === user._id ? "border-blue-500 bg-blue-50" : "hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-medium text-sm">{user.name}</p>
                        <p className="text-xs text-gray-500 mt-1">{user.email}</p>
                      </div>
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 capitalize text-xs">{user.role}</span>
                    </div>
                    <div className="mt-2 text-xs text-gray-400">{user.phone || "No phone"}</div>
                    <div className="mt-1 text-[11px] text-gray-400">Joined {formatDateTime(user.createdAt)}</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border rounded-xl p-4">
            {!selectedUser ? (
              <p className="text-sm text-gray-500">Select a user to view activities.</p>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3 mb-4">
                  <div>
                    <h2 className="text-xl font-semibold">{selectedUser.name}</h2>
                    <p className="text-sm text-gray-500">{selectedUser.email}</p>
                    <p className="text-xs text-gray-400 mt-1">{selectedUser.phone || "No phone"}</p>
                    {realtimeSummary?.topActiveUsers?.find((entry) => entry._id === selectedUser._id) ? (
                      <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                        <Radio size={11} />
                        Live now
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-4">
                  <div className="rounded-lg border bg-gray-50 p-3">
                    <p className="text-[11px] uppercase tracking-wide text-gray-500">Activities</p>
                    <p className="mt-1 text-xl font-bold text-gray-900">{activityStats.total}</p>
                  </div>
                  <div className="rounded-lg border bg-gray-50 p-3">
                    <p className="text-[11px] uppercase tracking-wide text-gray-500">Shortlist</p>
                    <p className="mt-1 text-xl font-bold text-blue-700">{activityStats.shortlist}</p>
                  </div>
                  <div className="rounded-lg border bg-gray-50 p-3">
                    <p className="text-[11px] uppercase tracking-wide text-gray-500">Compare</p>
                    <p className="mt-1 text-xl font-bold text-purple-700">{activityStats.compare}</p>
                  </div>
                  <div className="rounded-lg border bg-gray-50 p-3">
                    <p className="text-[11px] uppercase tracking-wide text-gray-500">Filters</p>
                    <p className="mt-1 text-xl font-bold text-amber-700">{activityStats.filters}</p>
                  </div>
                  <div className="rounded-lg border bg-gray-50 p-3">
                    <p className="text-[11px] uppercase tracking-wide text-gray-500">Site Visits</p>
                    <p className="mt-1 text-xl font-bold text-emerald-700">{activityStats.siteVisits}</p>
                  </div>
                </div>

                <div className="mb-4 grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-3">
                  <div className="flex items-center gap-2 rounded-lg border px-3 py-2">
                    <Activity size={15} className="text-gray-400" />
                    <input
                      value={activitySearch}
                      onChange={(event) => setActivitySearch(event.target.value)}
                      placeholder="Search user activities..."
                      className="w-full text-sm outline-none"
                    />
                  </div>
                  <select
                    value={activityFilter}
                    onChange={(event) => setActivityFilter(event.target.value as (typeof ACTION_FILTERS)[number])}
                    className="rounded-lg border px-3 py-2 text-sm bg-white"
                  >
                    <option value="all">All actions</option>
                    <option value="shortlist">Shortlist</option>
                    <option value="compare">Compare</option>
                    <option value="filter">Filters</option>
                    <option value="site-visit">Site Visits</option>
                  </select>
                </div>

                {loadingActivities ? (
                  <p className="text-sm text-gray-500">Loading activities...</p>
                ) : filteredActivities.length === 0 ? (
                  <p className="text-sm text-gray-500">No activities match this filter.</p>
                ) : (
                  <div className="space-y-3 max-h-[620px] overflow-auto pr-1">
                    {filteredActivities.map((item) => (
                      <div key={item._id} className="border rounded-lg p-3 bg-gray-50">
                        <div className="mb-1 flex items-center justify-between gap-2">
                          <p className="text-sm font-medium text-gray-900">{renderActivityText(item)}</p>
                          <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-gray-500">{item.action}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-xs text-gray-400">{formatDateTime(item.createdAt)}</p>
                          {item.ipAddress ? (
                            <span className="rounded bg-white px-1.5 py-0.5 text-[11px] text-gray-500">IP {item.ipAddress}</span>
                          ) : null}
                          {item.sessionId ? (
                            <span className="rounded bg-white px-1.5 py-0.5 text-[11px] text-gray-500">Session {item.sessionId.slice(0, 12)}</span>
                          ) : null}
                          <span className={`rounded px-1.5 py-0.5 text-[11px] ${item.isAuthenticated ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                            {item.isAuthenticated ? "Logged-in" : "Guest"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminUsers;
