import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import AdminLayout from "@/components/admin/AdminLayout";
import { apiClient } from "@/lib/apiClient";
import { getAdminProjects, Project } from "@/services/projectService";
import {
  Activity,
  Bot,
  MousePointerClick,
  Package,
  Plus,
  Users,
  AlertCircle,
} from "lucide-react";

const api = apiClient;
const DASHBOARD_PROJECT_FETCH_LIMIT = 100;

type AdminUser = {
  _id: string;
  name: string;
  email: string;
  role: string;
  createdAt?: string;
};

type ActivityApiItem = {
  _id: string;
  action?: string;
  details?: string;
  entityName?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
  userName?: string;
  ipAddress?: string;
  isAuthenticated?: boolean;
};

type DashboardActivity = {
  id: string;
  entityLabel: string;
  message: string;
  createdBy?: string;
  createdAt: string;
};

type RealtimeSummary = {
  activeWindowMinutes: number;
  activeUsersNow: number;
  activeGuestsNow: number;
  activeVisitorsNow: number;
};

const formatActivityMessage = (item: ActivityApiItem) => {
  const action = String(item.action || "");
  const metadata = item.metadata || {};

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

  if (action === "filter.apply") {
    const searchQuery = String(metadata.searchQuery || "").trim();
    const type = String(metadata.type || "").trim();
    const status = String(metadata.status || "").trim();
    const area = String(metadata.area || "").trim();
    const bhk = String(metadata.bhk || "").trim();
    const possession = String(metadata.possession || "").trim();
    const priceMin = Number(metadata.priceMin);
    const priceMax = Number(metadata.priceMax);
    const resultCount = Number(metadata.resultCount);
    const totalProjects = Number(metadata.totalProjects);
    const appliedFilters =
      metadata.appliedFilters && typeof metadata.appliedFilters === "object"
        ? (metadata.appliedFilters as Record<string, unknown>)
        : {};

    const parts: string[] = [];

    const resolvedSearch = String(appliedFilters.searchQuery || searchQuery).trim();
    const resolvedType = String(appliedFilters.type || type).trim();
    const resolvedStatus = String(appliedFilters.status || status).trim();
    const resolvedArea = String(appliedFilters.area || area).trim();
    const resolvedBhk = String(appliedFilters.bhk || bhk).trim();
    const resolvedPossession = String(appliedFilters.possession || possession).trim();

    if (resolvedSearch) parts.push(`search: ${resolvedSearch}`);
    if (resolvedType && resolvedType !== "all") parts.push(`type: ${resolvedType}`);
    if (resolvedStatus && resolvedStatus !== "all") parts.push(`status: ${resolvedStatus}`);
    if (resolvedArea && resolvedArea !== "all") parts.push(`area: ${resolvedArea}`);
    if (resolvedBhk && resolvedBhk !== "all") parts.push(`bhk: ${resolvedBhk}`);
    if (resolvedPossession && resolvedPossession !== "all") parts.push(`possession: ${resolvedPossession}`);

    const priceRangeData =
      appliedFilters.priceRange && typeof appliedFilters.priceRange === "object"
        ? (appliedFilters.priceRange as Record<string, unknown>)
        : null;
    const resolvedPriceMin = priceRangeData ? Number(priceRangeData.min) : priceMin;
    const resolvedPriceMax = priceRangeData ? Number(priceRangeData.max) : priceMax;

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

  if (action.startsWith("compare.")) {
    const compareProjectNames = Array.isArray(metadata.compareProjectNames)
      ? metadata.compareProjectNames.map((name) => String(name || "").trim()).filter(Boolean)
      : [];

    if (action === "compare.add") {
      const addedName = String(item.entityName || "project").trim();
      if (compareProjectNames.length > 0) {
        return `Added ${addedName} to compare: ${compareProjectNames.join(" vs ")}`;
      }
      return `Added ${addedName} to compare`;
    }

    if (action === "compare.remove") {
      const removedName = String(item.entityName || "project").trim();
      if (compareProjectNames.length > 0) {
        return `Removed ${removedName}. Remaining compare set: ${compareProjectNames.join(" vs ")}`;
      }
      return `Removed ${removedName} from compare`;
    }

    if (action === "compare.clear") {
      const previousCompareNames = Array.isArray(metadata.previousCompareNames)
        ? metadata.previousCompareNames.map((name) => String(name || "").trim()).filter(Boolean)
        : [];
      if (previousCompareNames.length > 0) {
        return `Cleared compare list: ${previousCompareNames.join(" vs ")}`;
      }
      return "Cleared compare list";
    }
  }

  return item.details || "Activity recorded";
};

const Dashboard: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [activities, setActivities] = useState<DashboardActivity[]>([]);
  const [rawActivities, setRawActivities] = useState<ActivityApiItem[]>([]);
  const [realtimeSummary, setRealtimeSummary] = useState<RealtimeSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setIsLoading(true);
        const [projectsResult, usersResult, activitiesResult] = await Promise.allSettled([
          getAdminProjects(1, DASHBOARD_PROJECT_FETCH_LIMIT),
          api.get("/admin/users"),
          api.get("/admin/activities", { params: { page: "1", limit: "60" } }),
        ]);

        if (projectsResult.status === "fulfilled") {
          setProjects((projectsResult.value?.data || []) as Project[]);
        } else {
          console.error("Projects fetch failed:", projectsResult.reason);
          setError("Failed to load projects");
        }

        if (usersResult.status === "fulfilled") {
          const userData = (usersResult.value.data?.data || usersResult.value.data || []) as AdminUser[];
          setUsers(Array.isArray(userData) ? userData : []);
        } else {
          console.error("Users fetch failed:", usersResult.reason);
        }

        if (activitiesResult.status === "fulfilled") {
          const activityData = (activitiesResult.value.data?.data || []) as ActivityApiItem[];
          setRawActivities(activityData);
          setActivities(
            activityData.slice(0, 12).map((item) => ({
              id: item._id,
              entityLabel: item.entityName || (item.action === "filter.apply" ? "Project Filters" : "Event"),
              message: formatActivityMessage(item),
              createdBy: `${item.userName || (item.isAuthenticated ? "User" : "Guest")}${item.ipAddress ? ` (${item.ipAddress})` : ""}`,
              createdAt: item.createdAt,
            })),
          );
        } else {
          console.error("Activities fetch failed:", activitiesResult.reason);
        }
      } catch (err) {
        setError("Failed to load dashboard data");
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  useEffect(() => {
    const loadRealtimeSummary = async () => {
      try {
        const res = await api.get("/admin/realtime/summary");
        const data = (res.data?.data || null) as RealtimeSummary | null;
        setRealtimeSummary(data);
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

  const chatbotActivities = rawActivities.filter((item) => String(item.action || "").startsWith("chatbot."));
  const chatbotSessionStarts = chatbotActivities.filter((item) => item.action === "chatbot.session.start").length;
  const chatbotSearchSubmits = chatbotActivities.filter((item) => item.action === "chatbot.search.submit").length;
  const chatbotProjectOpens = chatbotActivities.filter((item) => item.action === "chatbot.project.open").length;
  const chatbotPresetApplies = chatbotActivities.filter((item) => item.action === "chatbot.preset.apply").length;

  const chatbotClickThroughRate =
    chatbotSearchSubmits > 0 ? Math.round((chatbotProjectOpens / chatbotSearchSubmits) * 100) : 0;

  const presetUsageMap = chatbotActivities.reduce<Record<string, number>>((acc, item) => {
    if (item.action !== "chatbot.preset.apply") {
      return acc;
    }

    const metadata = item.metadata || {};
    const presetName = String(metadata.presetName || item.entityName || "Preset").trim();
    if (!presetName) {
      return acc;
    }

    acc[presetName] = (acc[presetName] || 0) + 1;
    return acc;
  }, {});

  const topPresetUsage = Object.entries(presetUsageMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  const statCards = [
    {
      label: "Total projects",
      value: projects.length,
      hint: "Listings in catalog",
      icon: Package,
    },
    {
      label: "Live users now",
      value: realtimeSummary?.activeVisitorsNow ?? 0,
      hint: `Users + guests in last ${realtimeSummary?.activeWindowMinutes ?? 5} minutes`,
      icon: Users,
    },
    {
      label: "Chatbot sessions",
      value: chatbotSessionStarts,
      hint: "Recent activity window",
      icon: Bot,
    },
    {
      label: "Search → open CTR",
      value: `${chatbotClickThroughRate}%`,
      hint: "Project opens / searches",
      icon: MousePointerClick,
    },
  ] as const;

  const funnelSteps = [
    { label: "Sessions", value: chatbotSessionStarts },
    { label: "Searches", value: chatbotSearchSubmits },
    { label: "Project opens", value: chatbotProjectOpens },
    { label: "Presets applied", value: chatbotPresetApplies },
  ] as const;

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div className="flex flex-col gap-6 border-b border-border pb-8 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
            <p className="max-w-xl text-sm text-muted-foreground">
              Catalog overview, chatbot usage, and team activity. Data refreshes when you load this page.
            </p>
            {isLoading ? <p className="pt-2 text-xs text-muted-foreground">Loading…</p> : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/add-project">
              <Button size="sm" className="gap-2">
                <Plus className="h-4 w-4" strokeWidth={1.75} />
                Add project
              </Button>
            </Link>
          </div>
        </div>

        {error ? (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Could not load data</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map(({ label, value, hint, icon: Icon }) => (
            <Card key={label} className="border-border shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
                <div className="rounded-md border border-border bg-muted/50 p-2">
                  <Icon className="h-4 w-4 text-foreground/80" strokeWidth={1.75} />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold tabular-nums tracking-tight">{value}</p>
                <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="border-border shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Bot className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                Chatbot funnel
              </CardTitle>
              <CardDescription>Session through preset usage (recent activity window).</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {funnelSteps.map((step) => (
                  <div key={step.label} className="rounded-lg border border-border bg-muted/30 px-3 py-3">
                    <p className="text-xs font-medium text-muted-foreground">{step.label}</p>
                    <p className="mt-1 text-xl font-semibold tabular-nums">{step.value}</p>
                  </div>
                ))}
              </div>
              <div className="flex items-start justify-between gap-4 rounded-lg border border-border px-3 py-3">
                <div className="flex gap-2">
                  <MousePointerClick className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
                  <div>
                    <p className="text-xs font-medium">Search → project CTR</p>
                    <p className="text-xs text-muted-foreground">Opens divided by searches</p>
                  </div>
                </div>
                <span className="text-lg font-semibold tabular-nums">{chatbotClickThroughRate}%</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm">
            <CardHeader>
              <CardTitle className="text-base font-semibold">Top presets</CardTitle>
              <CardDescription>Most applied chatbot filter presets.</CardDescription>
            </CardHeader>
            <CardContent>
              {topPresetUsage.length === 0 ? (
                <p className="text-sm text-muted-foreground">No preset usage yet.</p>
              ) : (
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {topPresetUsage.map(([name, count]) => (
                    <li key={name} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                      <span className="font-medium">{name}</span>
                      <span className="tabular-nums text-muted-foreground">{count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <Card className="border-border shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Users className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                Team
              </CardTitle>
              <CardDescription>Recent accounts.</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <p className="text-sm text-muted-foreground">Loading…</p>
              ) : users.length === 0 ? (
                <p className="text-sm text-muted-foreground">No users.</p>
              ) : (
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {users.slice(0, 6).map((user) => (
                    <li key={user._id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{user.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                      </div>
                      <span className="shrink-0 rounded-md border border-border bg-muted/50 px-2 py-0.5 text-xs capitalize text-muted-foreground">
                        {user.role}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Activity className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                Activity
              </CardTitle>
              <CardDescription>Latest events from the feed.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoading ? (
                <p className="text-sm text-muted-foreground">Loading…</p>
              ) : activities.length === 0 ? (
                <p className="text-sm text-muted-foreground">No records yet.</p>
              ) : (
                <div className="max-h-[360px] space-y-0 overflow-auto rounded-lg border border-border">
                  {activities.map((item, i) => (
                    <div
                      key={item.id}
                      className={cn(
                        "border-b border-border px-3 py-3 last:border-b-0",
                        i % 2 === 0 ? "bg-background" : "bg-muted/20"
                      )}
                    >
                      <p className="text-sm leading-snug">{item.message}</p>
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        {item.entityLabel} · {item.createdBy || "System"} ·{" "}
                        {new Date(item.createdAt).toLocaleString("en-IN", {
                          day: "numeric",
                          month: "short",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  ))}
                </div>
              )}
              <Button variant="outline" className="w-full" asChild>
                <Link to="/admin/users">User directory</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
};

export default Dashboard;
