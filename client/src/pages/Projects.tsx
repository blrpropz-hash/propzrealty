import { useState, useMemo, useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getProjects, Project } from "@/services/projectService";
import { projects as staticProjects } from "@/data/projects";
import { useCompare } from "@/contexts/CompareContext";
import { useShortlist } from "@/contexts/ShortlistContext";

import {
  MapPin,
  Building,
  Home,
  LandPlot,
  Search,
  GitCompareArrows,
  X,
  BookmarkPlus,
  Bookmark,
  LayoutGrid,
  ArrowUpRight,
  Filter,
  Sparkles,
  Phone,
  Heart,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

import { SiteFooter } from "@/components/layout/SiteFooter";
import { trackCta } from "@/lib/ctaTracker";
import ProjectsAdvancedFilters from "@/components/projects/ProjectsAdvancedFilters";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { processImageSrc } from "@/lib/imageUtils";
import { getProjectUrl } from "@/lib/projectUrl";
import { applySeo } from "@/lib/seo";
import {
  filterProjects as applyProjectFilters,
  getAvailableAreas,
  getAvailableAmenities,
  getAvailableBhkValues,
  getAvailableDevelopers,
  getAvailablePossessionValues,
  sortProjects,
  type ProjectSortOption,
} from "@/lib/filterProjects";
import {
  SavedSearchItem,
  SavedSearchFilters,
  loadSavedSearches,
  replaceSavedSearches,
} from "@/services/savedSearchService";
import { trackUserActivity } from "@/services/authService";
import {
  estimateCommuteMinutes,
  getCommuteHubs,
} from "@/lib/projectInsights";

const STATUS_STYLES: Record<string, { dot: string; text: string; bg: string }> = {
  "Ready to Move": { dot: "bg-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200/70" },
  "Under Construction": { dot: "bg-amber-500", text: "text-amber-700", bg: "bg-amber-50 border-amber-200/70" },
  "New Launch": { dot: "bg-blue-500", text: "text-blue-700", bg: "bg-blue-50 border-blue-200/70" },
  "Upcoming": { dot: "bg-slate-400", text: "text-slate-600", bg: "bg-slate-50 border-slate-200/70" },
};

function normalizeTypeFilter(value?: string | null) {
  const normalized = String(value || "").trim().toLowerCase();

  if (normalized === "apartments") return "apartment";
  if (normalized === "villas") return "villa";
  if (normalized === "plots") return "plot";

  return normalized;
}

function normalizeSignal(value?: string | null) {
  return String(value || "").trim().toLowerCase();
}

const ALLOWED_STATUS_FILTERS = new Set([
  "all",
  "Under Construction",
  "New Launch",
  "Upcoming",
]);

function addSignalWeight(map: Map<string, number>, rawKey: string, weight: number) {
  const key = normalizeSignal(rawKey);
  if (!key) return;
  map.set(key, (map.get(key) || 0) + weight);
}

export default function Projects() {
  const lastFilterLogSignatureRef = useRef("");

  const [searchQuery, setSearchQuery] = useState("");
  const [activeType, setActiveType] = useState("all");
  const [activeStatus, setActiveStatus] = useState("all");
  const [activeArea, setActiveArea] = useState("all");
  const [activeBhk, setActiveBhk] = useState("all");
  const [activePossession, setActivePossession] = useState("all");
  const [activeDeveloper, setActiveDeveloper] = useState("all");
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 500]);
  const [sortBy, setSortBy] = useState<ProjectSortOption>("relevance");
  const [hasReraOnly, setHasReraOnly] = useState(false);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [amenitiesMatch, setAmenitiesMatch] = useState<"all" | "any">("all");
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [projects, setProjects] = useState<Project[]>(staticProjects as Project[]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [savedSearches, setSavedSearches] = useState<SavedSearchItem[]>([]);
  const [savedSearchName, setSavedSearchName] = useState("");
  const [savedSearchError, setSavedSearchError] = useState("");
  const [commuteHub, setCommuteHub] = useState("all");
  const [maxCommute, setMaxCommute] = useState(60);
  const [viewMode, setViewMode] = useState<"grid" | "split">("grid");
  const [selectedMapProjectId, setSelectedMapProjectId] = useState("");

  const { addToCompare, removeFromCompare, isInCompare, compareList } = useCompare();
  const { shortlistIds, isShortlisted, toggleShortlist } = useShortlist();

  const [params, setSearchParams] = useSearchParams();

  const areaParam = params.get("area");
  const typeParam = params.get("type");
  const bhkParam = params.get("bhk");
  const statusParam = params.get("status");
  const searchParam = params.get("search");
  const possessionParam = params.get("possession");
  const priceMinParam = params.get("priceMin");
  const priceMaxParam = params.get("priceMax");
  const developerParam = params.get("developer");
  const sortParam = params.get("sort");
  const reraParam = params.get("rera");
  const amenitiesParam = params.get("amenities");
  const budgetParam = params.get("budget");

  useEffect(() => {
    if (areaParam) setActiveArea(areaParam);
    if (typeParam) setActiveType(normalizeTypeFilter(typeParam) || "all");
    if (bhkParam) setActiveBhk(bhkParam);
    if (statusParam && ALLOWED_STATUS_FILTERS.has(statusParam)) setActiveStatus(statusParam);
    if (searchParam) setSearchQuery(searchParam);
    if (possessionParam) setActivePossession(possessionParam);
    if (developerParam) setActiveDeveloper(developerParam);

    const hasPriceMinParam = priceMinParam !== null && String(priceMinParam).trim() !== "";
    const hasPriceMaxParam = priceMaxParam !== null && String(priceMaxParam).trim() !== "";
    const parsedMin = hasPriceMinParam ? Number(priceMinParam) : NaN;
    const parsedMax = hasPriceMaxParam ? Number(priceMaxParam) : NaN;

    if (hasPriceMinParam || hasPriceMaxParam) {
      setPriceRange([
        Number.isFinite(parsedMin) ? Math.max(0, Math.min(500, parsedMin)) : 0,
        Number.isFinite(parsedMax) ? Math.max(0, Math.min(500, parsedMax)) : 500,
      ]);
    } else if (budgetParam && !priceMinParam && !priceMaxParam) {
      const m = budgetParam.trim().match(/^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/);
      if (m) {
        const a = Number(m[1]);
        const b = Number(m[2]);
        if (Number.isFinite(a) && Number.isFinite(b)) {
          const lo = Math.max(0, Math.min(500, Math.min(a, b)));
          const hi = Math.max(0, Math.min(500, Math.max(a, b)));
          setPriceRange([lo, hi]);
        }
      }
    }

    if (sortParam && ["relevance", "price_asc", "price_desc", "newest"].includes(sortParam)) {
      setSortBy(sortParam as ProjectSortOption);
    }
    if (reraParam === "1" || reraParam === "true") setHasReraOnly(true);
    if (amenitiesParam) {
      setSelectedAmenities(
        amenitiesParam
          .split(",")
          .map((s) => decodeURIComponent(s.trim()))
          .filter(Boolean)
          .slice(0, 24)
      );
    }
  }, [
    areaParam,
    typeParam,
    bhkParam,
    statusParam,
    searchParam,
    possessionParam,
    priceMinParam,
    priceMaxParam,
    budgetParam,
    developerParam,
    sortParam,
    reraParam,
    amenitiesParam,
  ]);

  useEffect(() => {
    const fetchProjects = async () => {
      setLoading(true);
      setFetchError("");
      try {
        const data = await getProjects();
        if (import.meta.env.DEV) {
          console.log("[Propz Realty] GET /projects resolved, count:", Array.isArray(data) ? data.length : 0);
        }
        if (data && data.length > 0) {
          setProjects(data);
          setFetchError("");
        } else {
          setProjects(staticProjects as Project[]);
          setFetchError(
            "No published projects from the API. Run `npm run seed:projects` in /server (same MongoDB as this app), or publish drafts in Admin.",
          );
        }
      } catch (error) {
        console.error("Error fetching projects:", error);
        setProjects(staticProjects as Project[]);
        const hint = import.meta.env.DEV
          ? "Start the API (`cd server && npm start`), use the Vite dev server, or set VITE_API_URL in `.env.local`."
          : "Confirm the API is up and `VITE_API_URL` in the production build points to your API (e.g. https://api.propzrealty.in), then redeploy.";
        setFetchError(`Could not load projects. ${hint}`);
      } finally {
        setLoading(false);
      }
    };
    fetchProjects();
  }, []);

  useEffect(() => {
    applySeo({
      title: "Projects in Bengaluru | Propz Realty Platform",
      description: "Browse apartments, villas, and plots across Bengaluru with detailed pricing, configurations, and possession timelines.",
      keywords: ["Bangalore projects", "villa projects", "apartment listings", "property comparison"],
      canonicalUrl: "https://propzrealty.in/projects",
    });
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await loadSavedSearches();
        setSavedSearches(data);
      } catch (error) {
        console.error("Error loading saved searches:", error);
      }
    };

    load();
  }, []);

  const currentFilters: SavedSearchFilters = {
    type: activeType,
    status: activeStatus,
    area: activeArea,
    bhk: activeBhk,
    possession: activePossession,
    developer: activeDeveloper,
    searchQuery,
    priceMin: priceRange[0],
    priceMax: priceRange[1],
    amenities: selectedAmenities,
    amenitiesMatch,
    hasReraOnly,
    sortBy,
  };

  const applySavedSearch = (item: SavedSearchItem) => {
    const { filters } = item;
    setActiveType(filters.type || "all");
    setActiveStatus(filters.status || "all");
    setActiveArea(filters.area || "all");
    setActiveBhk(filters.bhk || "all");
    setActivePossession(filters.possession || "all");
    setActiveDeveloper(filters.developer || "all");
    setSearchQuery(filters.searchQuery || "");
    setPriceRange([
      Number.isFinite(filters.priceMin) ? filters.priceMin : 0,
      Number.isFinite(filters.priceMax) ? filters.priceMax : 500,
    ]);
    setSelectedAmenities(Array.isArray(filters.amenities) ? filters.amenities : []);
    setAmenitiesMatch(filters.amenitiesMatch === "any" ? "any" : "all");
    setHasReraOnly(Boolean(filters.hasReraOnly));
    const s = filters.sortBy;
    setSortBy(
      s && ["relevance", "price_asc", "price_desc", "newest"].includes(s) ? (s as ProjectSortOption) : "relevance"
    );
  };

  const handleSaveSearch = async () => {
    const normalizedName = savedSearchName.trim();
    if (!normalizedName) {
      setSavedSearchError("Enter a name for this search.");
      return;
    }

    const next = [
      {
        name: normalizedName,
        filters: currentFilters,
        createdAt: new Date().toISOString(),
      },
      ...savedSearches.filter((entry) => entry.name.toLowerCase() !== normalizedName.toLowerCase()),
    ].slice(0, 20);

    try {
      const saved = await replaceSavedSearches(next);
      setSavedSearches(saved);
      setSavedSearchName("");
      setSavedSearchError("");
    } catch (error) {
      console.error("Error saving search:", error);
      setSavedSearchError("Could not save this search right now.");
    }
  };

  const handleDeleteSearch = async (name: string) => {
    const next = savedSearches.filter((entry) => entry.name !== name);
    try {
      const saved = await replaceSavedSearches(next);
      setSavedSearches(saved);
    } catch (error) {
      console.error("Error deleting saved search:", error);
    }
  };

  const filteredBase = useMemo(() => {
    const base = applyProjectFilters(
      {
        searchQuery,
        area: activeArea !== "all" ? activeArea : undefined,
        type: activeType !== "all" ? normalizeTypeFilter(activeType) : undefined,
        status: activeStatus !== "all" ? activeStatus : undefined,
        bhk: activeBhk !== "all" ? activeBhk : undefined,
        priceMin: priceRange[0] > 0 ? priceRange[0] : undefined,
        priceMax: priceRange[1] < 500 ? priceRange[1] : undefined,
        possession: activePossession !== "all" ? activePossession : undefined,
        developer: activeDeveloper !== "all" ? activeDeveloper : undefined,
        amenities: selectedAmenities.length > 0 ? selectedAmenities : undefined,
        amenitiesMatch: selectedAmenities.length > 0 ? amenitiesMatch : undefined,
        hasReraOnly: hasReraOnly || undefined,
      },
      projects,
    );
    return base;
  }, [
    projects,
    searchQuery,
    activeArea,
    activeType,
    activeStatus,
    activeBhk,
    priceRange,
    activePossession,
    activeDeveloper,
    selectedAmenities,
    amenitiesMatch,
    hasReraOnly,
  ]);

  const preferenceSignals = useMemo(() => {
    const area = new Map<string, number>();
    const type = new Map<string, number>();
    const developer = new Map<string, number>();
    const amenity = new Map<string, number>();

    for (const saved of savedSearches) {
      addSignalWeight(area, saved.filters.area, 1.5);
      addSignalWeight(type, saved.filters.type, 1.5);
      addSignalWeight(developer, saved.filters.developer, 1.2);
      for (const a of saved.filters.amenities || []) {
        addSignalWeight(amenity, a, 1);
      }
    }

    const shortlistedProjects = projects.filter((p) => shortlistIds.includes(String(p.id || p._id || "")));

    for (const p of shortlistedProjects) {
      addSignalWeight(area, p.area, 4);
      addSignalWeight(type, p.type, 3.5);
      addSignalWeight(developer, p.developer || p.builder, 3);
      for (const a of p.amenities || []) {
        addSignalWeight(amenity, a, 1.2);
      }
    }

    for (const p of compareList) {
      addSignalWeight(area, p.area, 2.5);
      addSignalWeight(type, p.type, 2.5);
      addSignalWeight(developer, p.developer || p.builder, 2);
    }

    return { area, type, developer, amenity };
  }, [savedSearches, projects, shortlistIds, compareList]);

  const filtered = useMemo(() => {
    if (sortBy !== "relevance") {
      return sortProjects(filteredBase, sortBy);
    }

    const scored = [...filteredBase].map((project) => {
      let score = 0;

      score += preferenceSignals.area.get(normalizeSignal(project.area)) || 0;
      score += preferenceSignals.type.get(normalizeSignal(project.type)) || 0;
      score += preferenceSignals.developer.get(normalizeSignal(project.developer || project.builder)) || 0;

      const amenities = project.amenities || [];
      for (const a of amenities) {
        score += (preferenceSignals.amenity.get(normalizeSignal(a)) || 0) * 0.25;
      }

      if ((project.status || "").toLowerCase().includes("ready")) score += 1.25;
      if (project.rera && project.rera.trim()) score += 0.9;

      return { project, score };
    });

    scored.sort((left, right) => {
      if (right.score !== left.score) return right.score - left.score;
      return left.project.name.localeCompare(right.project.name);
    });

    return scored.map((item) => item.project);
  }, [filteredBase, sortBy, preferenceSignals]);

  const commuteHubs = useMemo(() => getCommuteHubs(), []);

  const filteredWithCommute = useMemo(() => {
    if (commuteHub === "all") return filtered;
    return filtered.filter((p) => estimateCommuteMinutes(p, commuteHub).peak <= maxCommute);
  }, [filtered, commuteHub, maxCommute]);

  const recommendedProjectIds = useMemo(() => {
    if (sortBy !== "relevance") return new Set<string>();
    return new Set(filteredWithCommute.slice(0, 3).map((p) => String(p.id || p._id || "")).filter(Boolean));
  }, [filteredWithCommute, sortBy]);

  const selectedMapProject = useMemo(() => {
    return filteredWithCommute.find((p) => String(p.id || p._id || "") === selectedMapProjectId) || filteredWithCommute[0] || null;
  }, [filteredWithCommute, selectedMapProjectId]);

  useEffect(() => {
    const nextId = String(selectedMapProject?.id || selectedMapProject?._id || "");
    if (!nextId) {
      setSelectedMapProjectId("");
      return;
    }
    if (nextId !== selectedMapProjectId) {
      setSelectedMapProjectId(nextId);
    }
  }, [selectedMapProject, selectedMapProjectId]);

  const availableAreas = useMemo(() => getAvailableAreas(projects), [projects]);
  const availableBhkValues = useMemo(() => getAvailableBhkValues(projects), [projects]);
  const availablePossessionValues = useMemo(() => getAvailablePossessionValues(projects), [projects]);
  const availableDevelopers = useMemo(() => getAvailableDevelopers(projects), [projects]);
  const availableAmenities = useMemo(() => getAvailableAmenities(projects), [projects]);

  const activeFilterCount = [
    searchQuery.trim().length > 0,
    activeType !== "all",
    activeStatus !== "all",
    activeArea !== "all",
    activeBhk !== "all",
    activePossession !== "all",
    activeDeveloper !== "all",
    priceRange[0] > 0 || priceRange[1] < 500,
    selectedAmenities.length > 0,
    selectedAmenities.length > 0 && amenitiesMatch === "any",
    hasReraOnly,
    commuteHub !== "all",
    commuteHub !== "all" && maxCommute !== 60,
    sortBy !== "relevance",
  ].filter(Boolean).length;

  const toggleAmenity = (label: string) => {
    setSelectedAmenities((prev) => (prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]));
  };

  useEffect(() => {
    const normalizedSearch = searchQuery.trim();
    const hasAnyFilter =
      normalizedSearch.length > 0 ||
      activeType !== "all" ||
      activeStatus !== "all" ||
      activeArea !== "all" ||
      activeBhk !== "all" ||
      activePossession !== "all" ||
      activeDeveloper !== "all" ||
      priceRange[0] > 0 ||
      priceRange[1] < 500 ||
      selectedAmenities.length > 0 ||
      hasReraOnly ||
      sortBy !== "relevance";

    if (!hasAnyFilter) {
      return;
    }

    const metadata = {
      searchQuery: normalizedSearch,
      type: activeType,
      status: activeStatus,
      area: activeArea,
      bhk: activeBhk,
      possession: activePossession,
      priceMin: priceRange[0],
      priceMax: priceRange[1],
      resultCount: filtered.length,
      totalProjects: projects.length,
      activeFilterCount,
      appliedFilters: {
        searchQuery: normalizedSearch || undefined,
        type: activeType !== "all" ? activeType : undefined,
        status: activeStatus !== "all" ? activeStatus : undefined,
        area: activeArea !== "all" ? activeArea : undefined,
        bhk: activeBhk !== "all" ? activeBhk : undefined,
        possession: activePossession !== "all" ? activePossession : undefined,
        developer: activeDeveloper !== "all" ? activeDeveloper : undefined,
        amenities: selectedAmenities.length ? selectedAmenities : undefined,
        hasReraOnly: hasReraOnly || undefined,
        sortBy: sortBy !== "relevance" ? sortBy : undefined,
        priceRange:
          priceRange[0] > 0 || priceRange[1] < 500
            ? {
                min: priceRange[0],
                max: priceRange[1],
              }
            : undefined,
      },
    };

    const signature = JSON.stringify(metadata);
    if (signature === lastFilterLogSignatureRef.current) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      lastFilterLogSignatureRef.current = signature;
      void trackUserActivity({
        action: "filter.apply",
        entityType: "project",
        details: `Applied project filters (${filtered.length} results)`,
        metadata,
      });
    }, 900);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [
    activeArea,
    activeBhk,
    activeDeveloper,
    activePossession,
    activeStatus,
    activeType,
    activeFilterCount,
    filtered.length,
    priceRange,
    projects.length,
    searchQuery,
    selectedAmenities,
    hasReraOnly,
    sortBy,
  ]);

  const typeFilters = [
    { key: "all", label: "All", icon: Home },
    { key: "apartment", label: "Apartments", icon: Building },
    { key: "villa", label: "Villas", icon: Home },
    { key: "plot", label: "Plots", icon: LandPlot },
  ];

  const statusFilters = [
    "all",
    "Under Construction",
    "New Launch",
    "Upcoming",
  ];

  const syncDeveloperUrl = (value: string) => {
    const next = new URLSearchParams(params);
    if (value === "all") {
      next.delete("developer");
    } else {
      next.set("developer", value);
    }
    setSearchParams(next, { replace: true });
  };

  const resetAllFilters = () => {
    setActiveArea("all");
    setActiveBhk("all");
    setActivePossession("all");
    setActiveDeveloper("all");
    setPriceRange([0, 500]);
    setActiveType("all");
    setActiveStatus("all");
    setSearchQuery("");
    setSelectedAmenities([]);
    setAmenitiesMatch("all");
    setHasReraOnly(false);
    setSortBy("relevance");
    setCommuteHub("all");
    setMaxCommute(60);
    syncDeveloperUrl("all");
  };

  const budgetPresets: { label: string; range: [number, number] }[] = [
    { label: "≤ 1 Cr", range: [0, 100] },
    { label: "1 – 2 Cr", range: [100, 200] },
    { label: "2 Cr +", range: [200, 500] },
  ];

  const filtersPanel = (compact?: boolean) => (
    <ProjectsAdvancedFilters
      activeArea={activeArea}
      setActiveArea={setActiveArea}
      availableAreas={availableAreas}
      activeBhk={activeBhk}
      setActiveBhk={setActiveBhk}
      availableBhkValues={availableBhkValues}
      activePossession={activePossession}
      setActivePossession={setActivePossession}
      availablePossessionValues={availablePossessionValues}
      activeDeveloper={activeDeveloper}
      setActiveDeveloper={setActiveDeveloper}
      onDeveloperChange={syncDeveloperUrl}
      availableDevelopers={availableDevelopers}
      priceRange={priceRange}
      setPriceRange={setPriceRange}
      selectedAmenities={selectedAmenities}
      toggleAmenity={toggleAmenity}
      availableAmenities={availableAmenities}
      amenitiesMatch={amenitiesMatch}
      setAmenitiesMatch={setAmenitiesMatch}
      hasReraOnly={hasReraOnly}
      setHasReraOnly={setHasReraOnly}
      activeFilterCount={activeFilterCount}
      onResetAll={resetAllFilters}
      compact={compact}
    />
  );

  return (
    <div className="min-h-screen bg-mesh">
      <div className="relative border-b border-border/40 bg-[linear-gradient(135deg,hsl(var(--foreground)/0.08)_0%,transparent_45%),radial-gradient(ellipse_80%_80%_at_100%_-20%,hsl(var(--primary)/0.12),transparent)]">
        <div className="container relative pb-12 pt-6 md:pb-16 md:pt-10">
          {fetchError ? (
            <div
              role="status"
              className="mb-6 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-sm text-foreground md:px-5"
            >
              <p className="font-semibold text-amber-950 dark:text-amber-100">Showing offline sample listings</p>
              <p className="mt-1 text-amber-950/90 dark:text-amber-50/90">{fetchError}</p>
            </div>
          ) : null}
          <div className="max-w-4xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-primary">Projects</p>
            <h1 className="font-display mt-3 text-4xl font-semibold leading-[1.08] tracking-tight text-foreground md:text-6xl">
              Find your home in Bengaluru
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">
              {loading
                ? "Loading…"
                : `${filteredWithCommute.length} of ${projects.length} projects match your filters. Use the filters on the left (or tap Filters on your phone). Use the chat button to search in your own words.`}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button
                asChild
                size="lg"
                className="rounded-2xl bg-[hsl(4_98%_22%)] text-[hsl(39_51%_91%)] hover:bg-[hsl(4_98%_18%)]"
              >
                <a
                  href="tel:8951615151"
                  onClick={() => trackCta({ ctaType: "call", project: "Projects hero" })}
                >
                  <Phone className="mr-2 h-5 w-5" />
                  Call now
                </a>
              </Button>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-4 lg:flex-row lg:items-stretch">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" strokeWidth={2} />
              <Input
                type="search"
                placeholder="Search projects, micro-markets, builders…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-14 rounded-2xl border-border/50 bg-background/90 pl-14 pr-4 text-base shadow-[0_8px_40px_-12px_hsl(222_20%_12%/0.12)] backdrop-blur-xl"
              />
            </div>
            <div className="flex flex-wrap gap-2 lg:flex-nowrap">
              <Select value={sortBy} onValueChange={(v) => setSortBy(v as ProjectSortOption)}>
                <SelectTrigger className="h-14 min-w-[200px] rounded-2xl border-border/50 bg-background/90 px-5 shadow-sm backdrop-blur">
                  <SelectValue placeholder="Sort" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="relevance">Recommended</SelectItem>
                  <SelectItem value="price_asc">Price · low to high</SelectItem>
                  <SelectItem value="price_desc">Price · high to low</SelectItem>
                  <SelectItem value="newest">Newest on platform</SelectItem>
                </SelectContent>
              </Select>
                <div className="inline-flex h-14 items-center gap-1 rounded-2xl border border-border/60 bg-background/90 p-1 shadow-sm backdrop-blur">
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    className={cn(
                      "inline-flex h-12 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition-colors",
                      viewMode === "grid" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <LayoutGrid className="h-4 w-4" /> Grid
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("split")}
                    className={cn(
                      "inline-flex h-12 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition-colors",
                      viewMode === "split" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <MapPin className="h-4 w-4" /> Split
                  </button>
                </div>
              <Sheet open={filterSheetOpen} onOpenChange={setFilterSheetOpen}>
                <SheetTrigger asChild>
                  <Button type="button" variant="outline" className="h-14 gap-2 rounded-2xl border-border/60 bg-background/90 px-6 shadow-sm backdrop-blur lg:hidden">
                    <Filter className="h-4 w-4" />
                    Filters
                    {activeFilterCount > 0 ? (
                      <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground">
                        {activeFilterCount}
                      </span>
                    ) : null}
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-full overflow-y-auto border-border/40 bg-background/95 p-0 sm:max-w-md">
                  <SheetHeader className="border-b border-border/40 px-5 py-4 text-left">
                    <SheetTitle className="font-display text-xl">Filters</SheetTitle>
                  </SheetHeader>
                  <div className="p-4">{filtersPanel(true)}</div>
                </SheetContent>
              </Sheet>
            </div>
          </div>

          {fetchError && !loading ? <p className="mt-4 text-sm text-destructive">{fetchError}</p> : null}
        </div>
      </div>

      <div className="container py-10 pb-28 md:pb-10">
        <div className="mb-10 grid gap-8 lg:grid-cols-[minmax(320px,380px)_1fr] lg:items-start lg:gap-12">
          <aside className="hidden lg:sticky lg:top-24 lg:block lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto">
            {filtersPanel()}
          </aside>

          <div className="min-w-0">
        {/* Saved Searches — compact inline row */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/50 bg-card px-4 py-3">
          <div className="flex items-center gap-1.5 shrink-0">
            <Bookmark className="h-3.5 w-3.5 text-primary" />
            <span className="text-xs font-semibold text-muted-foreground">Saved</span>
          </div>
          {savedSearches.length > 0 ? (
            <>
              {savedSearches.map((entry) => (
                <div key={entry.name} className="inline-flex items-center gap-0.5 rounded-full border border-border/70 bg-background px-2.5 py-1">
                  <button
                    onClick={() => applySavedSearch(entry)}
                    className="text-xs font-medium hover:text-primary transition-colors"
                  >
                    {entry.name}
                  </button>
                  <button
                    onClick={() => handleDeleteSearch(entry.name)}
                    className="ml-0.5 rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-destructive transition-colors"
                    aria-label={`Delete saved search ${entry.name}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </>
          ) : (
            <span className="text-xs text-muted-foreground">No saved searches yet.</span>
          )}
          <div className="ml-auto flex items-center gap-1.5">
            <input
              type="text"
              value={savedSearchName}
              onChange={(e) => { setSavedSearchName(e.target.value); if (savedSearchError) setSavedSearchError(""); }}
              placeholder="Name & save…"
              className="h-8 w-36 rounded-full border border-border/60 bg-background px-3 text-xs outline-none focus:border-primary/60"
            />
            <button
              onClick={handleSaveSearch}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-semibold text-white hover:bg-primary/90 transition-colors"
            >
              <BookmarkPlus className="h-3.5 w-3.5" /> Save
            </button>
          </div>
          {savedSearchError && <p className="w-full text-xs text-destructive">{savedSearchError}</p>}
        </div>

        <div className="mt-8 flex flex-wrap gap-2">
          {typeFilters.map((f) => {
            const Icon = f.icon;
            const on = activeType === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setActiveType(f.key)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-all",
                  on
                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                    : "border-border/80 bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4" strokeWidth={2} />
                {f.label}
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {statusFilters.map((s) => {
            const on = activeStatus === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setActiveStatus(s)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-medium transition-all md:px-4 md:py-2 md:text-sm",
                  on
                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                    : "border-border/80 bg-muted/30 text-muted-foreground hover:border-primary/30 hover:text-foreground"
                )}
              >
                {s === "all" ? "All status" : s}
              </button>
            );
          })}
        </div>

        <div className="mt-4 rounded-2xl border border-border/50 bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-primary">Commute-first search</p>
              <p className="text-xs text-muted-foreground">Rank and filter projects by estimated peak-hour commute to your work hub.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Select value={commuteHub} onValueChange={setCommuteHub}>
                <SelectTrigger className="h-10 min-w-[210px] rounded-xl border-border/60 bg-background px-3">
                  <SelectValue placeholder="Select work hub" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All hubs</SelectItem>
                  {commuteHubs.map((hub) => (
                    <SelectItem key={hub.key} value={hub.key}>
                      {hub.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={String(maxCommute)} onValueChange={(v) => setMaxCommute(Number(v))}>
                <SelectTrigger className="h-10 min-w-[150px] rounded-xl border-border/60 bg-background px-3">
                  <SelectValue placeholder="Max commute" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="35">Within 35 min</SelectItem>
                  <SelectItem value="45">Within 45 min</SelectItem>
                  <SelectItem value="60">Within 60 min</SelectItem>
                  <SelectItem value="75">Within 75 min</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Budget bands</span>
          {budgetPresets.map(({ label, range }) => {
            const on = priceRange[0] === range[0] && priceRange[1] === range[1];
            return (
              <button
                key={label}
                type="button"
                onClick={() => setPriceRange(range)}
                className={cn(
                  "rounded-full border px-4 py-2 text-xs font-semibold transition-all md:text-sm",
                  on
                    ? "border-primary bg-primary text-primary-foreground shadow-md"
                    : "border-border/70 bg-background/80 hover:border-primary/40",
                )}
              >
                {label}
              </button>
            );
          })}
        </div>

        {activeFilterCount > 0 ? (
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Active</span>
            {searchQuery.trim().length > 0 ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40"
              >
                Search: {searchQuery.trim()}
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
            {activeType !== "all" ? (
              <button
                type="button"
                onClick={() => setActiveType("all")}
                className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40"
              >
                {typeFilters.find((t) => t.key === activeType)?.label ?? activeType}
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
            {activeStatus !== "all" ? (
              <button
                type="button"
                onClick={() => setActiveStatus("all")}
                className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40"
              >
                {activeStatus}
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
            {activeArea !== "all" ? (
              <button
                type="button"
                onClick={() => setActiveArea("all")}
                className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40"
              >
                {activeArea}
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
            {activeBhk !== "all" ? (
              <button
                type="button"
                onClick={() => setActiveBhk("all")}
                className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40"
              >
                {activeBhk} BHK
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
            {activePossession !== "all" ? (
              <button
                type="button"
                onClick={() => setActivePossession("all")}
                className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40"
              >
                {activePossession}
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
            {activeDeveloper !== "all" ? (
              <button
                type="button"
                onClick={() => {
                  setActiveDeveloper("all");
                  syncDeveloperUrl("all");
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40"
              >
                {activeDeveloper}
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
            {priceRange[0] > 0 || priceRange[1] < 500 ? (
              <button
                type="button"
                onClick={() => setPriceRange([0, 500])}
                className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40"
              >
                ₹{priceRange[0]}L–{priceRange[1] >= 500 ? "5Cr+" : `${priceRange[1]}L`}
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
            {selectedAmenities.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => toggleAmenity(a)}
                className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40"
              >
                {a}
                <X className="h-3.5 w-3.5" />
              </button>
            ))}
            {selectedAmenities.length > 0 && amenitiesMatch === "any" ? (
              <button
                type="button"
                onClick={() => setAmenitiesMatch("all")}
                className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border/70 bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40"
              >
                Amenities: any match
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
            {hasReraOnly ? (
              <button
                type="button"
                onClick={() => setHasReraOnly(false)}
                className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/60"
              >
                RERA
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
            {commuteHub !== "all" ? (
              <button
                type="button"
                onClick={() => {
                  setCommuteHub("all");
                  setMaxCommute(60);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40"
              >
                Commute: {commuteHubs.find((hub) => hub.key === commuteHub)?.label || commuteHub}
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
            {commuteHub !== "all" && maxCommute !== 60 ? (
              <button
                type="button"
                onClick={() => setMaxCommute(60)}
                className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40"
              >
                Max commute: {maxCommute} min
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
            {sortBy !== "relevance" ? (
              <button
                type="button"
                onClick={() => setSortBy("relevance")}
                className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40"
              >
                Sort: {sortBy.replace("_", " ")}
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}

            <button
              type="button"
              onClick={resetAllFilters}
              className="rounded-full border border-border/70 bg-background px-3 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              Clear all
            </button>
          </div>
        ) : null}

        {viewMode === "split" && !loading && filteredWithCommute.length > 0 ? (
          <div className="mt-10 grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {filteredWithCommute.map((project) => {
                const id = String(project.id || project._id || "");
                const isRecommended = recommendedProjectIds.has(id);
                const status = STATUS_STYLES[project.status] ?? STATUS_STYLES["Upcoming"];
                return (
                  <article
                    key={project.id}
                    onMouseEnter={() => setSelectedMapProjectId(id)}
                    className={cn(
                      "group overflow-hidden rounded-2xl border border-border/50 bg-card shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/20 hover:shadow-card-hover",
                      selectedMapProjectId === id && "ring-2 ring-primary/35",
                    )}
                  >
                    <Link to={getProjectUrl(project)} className="block">
                      <div className="relative aspect-[16/10] overflow-hidden">
                        <img
                          src={processImageSrc(project.image)}
                          alt={project.imageAlt || project.name}
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                    </Link>

                    <div className="border-t border-border/40 bg-card/95 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${status.bg} ${status.text}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                          {project.status}
                        </span>
                        <div className="flex items-center gap-2">
                          {isRecommended ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/60 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">
                              <Sparkles className="h-3 w-3" /> Recommended
                            </span>
                          ) : null}
                          <span className="rounded-full border border-border/70 bg-muted/30 px-2.5 py-1 text-[11px] font-semibold capitalize text-foreground">
                            {project.type}
                          </span>
                        </div>
                      </div>
                      <p className="mt-2 truncate text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{project.developer}</p>

                      <h3 className="mt-3 line-clamp-1 font-display text-lg font-bold leading-tight text-foreground">{project.name}</h3>

                      <div className="mt-2.5 flex items-center gap-3 text-[13px] text-muted-foreground">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-primary/70" />
                          <span className="line-clamp-1">{project.location}</span>
                        </span>
                        <span className="flex shrink-0 items-center gap-1.5">
                          <Building className="h-3.5 w-3.5 text-primary/70" />
                          {project.sizes}
                        </span>
                      </div>

                      <div className="my-4 border-t border-border/40" />

                      <div className="flex items-end justify-between">
                        <div>
                        <p className="text-[11px] uppercase tracking-[0.08em] text-muted-foreground">Starting from</p>
                        <p className="mt-0.5 font-display text-xl font-bold text-primary">{project.priceRange}</p>
                        </div>
                        <span className="rounded-full bg-muted px-3 py-1 text-[12px] font-medium text-muted-foreground">{project.pricePerSqft}</span>
                      </div>

                      <div className="mt-4 grid grid-cols-3 gap-2">
                        <Link
                          to={getProjectUrl(project)}
                          className="inline-flex items-center justify-center gap-1 rounded-xl bg-foreground px-1 py-2.5 text-center text-[11px] font-semibold leading-tight text-background transition hover:bg-foreground/90 sm:gap-1.5 sm:px-2 sm:text-sm"
                        >
                          View <ArrowUpRight className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            isInCompare(project.id) ? removeFromCompare(project.id) : addToCompare(project)
                          }
                          className={cn(
                            "inline-flex flex-col items-center justify-center gap-0.5 rounded-xl border px-1 py-2 text-[11px] font-semibold leading-tight transition-colors sm:flex-row sm:gap-1 sm:py-2.5 sm:text-sm",
                            isInCompare(project.id)
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border/80 bg-background hover:border-primary/50",
                          )}
                        >
                          <GitCompareArrows className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                          <span>{isInCompare(project.id) ? "Added" : "Compare"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void toggleShortlist(project.id)}
                          className={cn(
                            "inline-flex flex-col items-center justify-center gap-0.5 rounded-xl border px-1 py-2 text-[11px] font-semibold leading-tight transition-colors sm:flex-row sm:gap-1 sm:py-2.5 sm:text-sm",
                            isShortlisted(project.id)
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-border/80 bg-background hover:border-primary/50",
                          )}
                        >
                          <Heart
                            className={cn(
                              "h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4",
                              isShortlisted(project.id) && "fill-primary text-primary",
                            )}
                          />
                          <span className="max-w-[4.5rem] truncate sm:max-w-none">{isShortlisted(project.id) ? "Saved" : "Shortlist"}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <aside className="xl:sticky xl:top-24 xl:h-fit">
              <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-card">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">Map Preview</p>
                <h3 className="mt-1 line-clamp-1 font-display text-lg font-bold text-foreground">
                  {selectedMapProject?.name || "Select a project"}
                </h3>
                <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{selectedMapProject?.location || ""}</p>

                {selectedMapProject ? (
                  <div className="mt-3 overflow-hidden rounded-xl border border-border/60">
                    <iframe
                      title="Selected project map"
                      width="100%"
                      height="280"
                      loading="lazy"
                      style={{ border: 0 }}
                      src={`https://maps.google.com/maps?q=${encodeURIComponent(selectedMapProject.location || selectedMapProject.area || "Bengaluru")}&output=embed`}
                    />
                  </div>
                ) : null}

                <div className="mt-3 space-y-2">
                  {filteredWithCommute.slice(0, 6).map((project, index) => {
                    const id = String(project.id || project._id || "");
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setSelectedMapProjectId(id)}
                        className={cn(
                          "flex w-full items-center justify-between gap-2 rounded-xl border border-border/60 px-3 py-2 text-left transition-colors",
                          selectedMapProjectId === id ? "bg-primary/8 border-primary/35" : "hover:border-primary/30",
                        )}
                      >
                        <span className="min-w-0">
                          <span className="line-clamp-1 block text-sm font-semibold text-foreground">{index + 1}. {project.name}</span>
                          <span className="line-clamp-1 block text-xs text-muted-foreground">{project.location}</span>
                        </span>
                        <MapPin className="h-4 w-4 shrink-0 text-primary" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </aside>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-2">
            {filteredWithCommute.map((project) => {
              const id = String(project.id || project._id || "");
              const isRecommended = recommendedProjectIds.has(id);
              const status = STATUS_STYLES[project.status] ?? STATUS_STYLES["Upcoming"];
              return (
                <article
                  key={project.id}
                  className="group overflow-hidden rounded-2xl border border-border/50 bg-card shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/20 hover:shadow-card-hover"
                >
                  <Link to={getProjectUrl(project)} className="block">
                    <div className="relative aspect-[16/10] overflow-hidden">
                      <img
                        src={processImageSrc(project.image)}
                        alt={project.imageAlt || project.name}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                  </Link>
                  <div className="border-t border-border/40 bg-card/95 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${status.bg} ${status.text}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                        {project.status}
                      </span>
                      <div className="flex items-center gap-2">
                        {isRecommended ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/60 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">
                            <Sparkles className="h-3 w-3" /> Recommended
                          </span>
                        ) : null}
                        <span className="rounded-full border border-border/70 bg-muted/30 px-2.5 py-1 text-[11px] font-semibold capitalize text-foreground">
                          {project.type}
                        </span>
                      </div>
                    </div>
                    <p className="mt-2 truncate text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{project.developer}</p>
                    <h3 className="mt-3 line-clamp-1 font-display text-lg font-bold leading-tight text-foreground">{project.name}</h3>
                    <div className="mt-2.5 flex items-center gap-3 text-[13px] text-muted-foreground">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-primary/70" />
                        <span className="line-clamp-1">{project.location}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        <Building className="h-3.5 w-3.5 text-primary/70" />
                        {project.sizes}
                      </span>
                    </div>
                    {commuteHub !== "all" ? (
                      <div className="mt-2">
                        <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-semibold text-primary">
                          Peak commute ~{estimateCommuteMinutes(project, commuteHub).peak}m
                        </span>
                      </div>
                    ) : null}
                    <div className="my-4 border-t border-border/40" />
                    <div className="flex items-end justify-between">
                      <div>
                      <p className="text-[11px] uppercase tracking-[0.08em] text-muted-foreground">Starting from</p>
                      <p className="mt-0.5 font-display text-xl font-bold text-primary">{project.priceRange}</p>
                      </div>
                      <span className="rounded-full bg-muted px-3 py-1 text-[12px] font-medium text-muted-foreground">{project.pricePerSqft}</span>
                    </div>
                    <div className="mt-4 grid grid-cols-3 gap-2">
                      <Link
                        to={getProjectUrl(project)}
                        className="inline-flex items-center justify-center gap-1 rounded-xl bg-foreground px-1 py-2.5 text-center text-[11px] font-semibold leading-tight text-background transition hover:bg-foreground/90 sm:gap-1.5 sm:px-2 sm:text-sm"
                      >
                        View <ArrowUpRight className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          isInCompare(project.id) ? removeFromCompare(project.id) : addToCompare(project)
                        }
                        className={cn(
                          "inline-flex flex-col items-center justify-center gap-0.5 rounded-xl border px-1 py-2 text-[11px] font-semibold leading-tight transition-colors sm:flex-row sm:gap-1 sm:py-2.5 sm:text-sm",
                          isInCompare(project.id)
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border/80 bg-background hover:border-primary/50",
                        )}
                      >
                        <GitCompareArrows className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                        <span>{isInCompare(project.id) ? "Added" : "Compare"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleShortlist(project.id)}
                        className={cn(
                          "inline-flex flex-col items-center justify-center gap-0.5 rounded-xl border px-1 py-2 text-[11px] font-semibold leading-tight transition-colors sm:flex-row sm:gap-1 sm:py-2.5 sm:text-sm",
                          isShortlisted(project.id)
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border/80 bg-background hover:border-primary/50",
                        )}
                      >
                        <Heart
                          className={cn(
                            "h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4",
                            isShortlisted(project.id) && "fill-primary text-primary",
                          )}
                        />
                        <span className="max-w-[4.5rem] truncate sm:max-w-none">{isShortlisted(project.id) ? "Saved" : "Shortlist"}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}

            {!loading && filteredWithCommute.length === 0 && (
              <div className="col-span-full rounded-3xl border border-dashed border-border/60 bg-muted/20 py-20 text-center">
                <LayoutGrid className="mx-auto mb-4 h-12 w-12 text-primary/30" />
                <p className="font-display text-xl font-semibold">No projects match your filters</p>
                <p className="mt-2 text-sm text-muted-foreground">Try clearing some filters or changing budget and area.</p>
                <Button type="button" variant="outline" className="mt-6 rounded-2xl" onClick={resetAllFilters}>
                  Clear all filters
                </Button>
              </div>
            )}
          </div>
        )}

        {!loading && filteredWithCommute.length === 0 && viewMode === "split" && (
          <div className="mt-10 rounded-3xl border border-dashed border-border/60 bg-muted/20 py-20 text-center">
            <LayoutGrid className="mx-auto mb-4 h-12 w-12 text-primary/30" />
            <p className="font-display text-xl font-semibold">No projects match your filters</p>
            <p className="mt-2 text-sm text-muted-foreground">Try clearing some filters or changing budget and area.</p>
            <Button type="button" variant="outline" className="mt-6 rounded-2xl" onClick={resetAllFilters}>
              Clear all filters
            </Button>
          </div>
        )}
          </div>
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}